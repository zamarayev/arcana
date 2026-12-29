import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import spreadsViewSource from '../views/SpreadsView.tsx?raw';
import {
  getAllTraditionCoveragesCache,
  evaluateInterpretationCompleteness,
  getCorrespondences,
  getInterpretation,
  getInterpretationBundle,
  getPsychologyProfile,
  getSymbolism,
  getTradition,
  getTraditionCoverage,
  resolveText,
} from '../adapters/knowledgeAdapter';
import {
  CardInterpretationBlocks,
  warmCardInterpretationBlocks,
} from '../components/CardInterpretationBlocks';
import { loadAllCards, loadCardsById, loadCardsCatalog } from '../data/cards';
import { resetAllKnowledgeCaches } from '../data/knowledge/asyncCache';
import { makeLocalizedV4 } from '../data/knowledge/localization';
import { migrateLegacyReadings } from '../data/knowledge/cardsV4';
import { UI_COPY } from '../i18n/translations';
import {
  DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG,
  ENCYCLOPEDIA_REVIEW_STORAGE_KEY,
  loadEncyclopediaReviewConfig,
  saveEncyclopediaReviewConfig,
  selectEncyclopediaStandaloneTradition,
  toggleEncyclopediaAdditionalTradition,
} from '../infrastructure/encyclopediaReview';
import {
  DEFAULT_SETTINGS,
  exportAllLocalData,
  extractInterpretationConfig,
  importLocalData,
  loadReadings,
  loadSettings,
  normalizeInterpretationSettings,
  saveSettings,
  selectStandaloneTraditionSetting,
  toggleAdditionalTraditionSetting,
  upsertReading,
} from '../infrastructure/storage';
import {
  AdditionalTraditionsUiContext,
  InterpretationSettingsPanel,
  PUBLIC_TRADITION_IDS,
  sanitizeInterpretationConfig,
  SHOW_ADDITIONAL_TRADITIONS,
} from '../components/InterpretationSettingsPanel';
import {
  ProvenanceUiContext,
  SHOW_PROVENANCE_UI,
} from '../components/ProvenanceFooter';
import {
  ReadingSynthesisPanel,
  warmReadingSynthesisPanel,
} from '../components/ReadingSynthesisPanel';
import { ReadingComparisonSynthesisPanel } from '../components/ReadingComparisonSynthesisPanel';
import { DailyView } from '../views/DailyView';
import {
  EncyclopediaView,
  warmEncyclopediaCardDetail,
} from '../views/EncyclopediaView';
import { HistoryView } from '../views/HistoryView';
import { ProfileView } from '../views/ProfileView';
import {
  buildCardInterpretationSnapshots,
  buildEditorialEnglishFallback,
  getCardInterpretationEntry,
} from './deck';
import { isSynthesisSupportedForTradition, synthesizeReading } from './synthesis';
import type { DrawnCardRecord, InterpretationConfigSnapshot, ReadingRecord, UserSettings } from './types';
import type { AdditionalTraditionId, Interpretation, TraditionId } from './types/knowledge';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('ARCANA Interpretation System — Two-Level Architecture & Authenticity', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: mockStorage,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('1. Sets sane defaults for new users (ARCANA base, no additionals, primary mode)', () => {
    const normalized = normalizeInterpretationSettings(undefined);
    expect(DEFAULT_SETTINGS.baseInterpretationSystem).toBe('arcana_editorial');
    expect(DEFAULT_SETTINGS.interpretationSystemMode).toBe('arcana');
    expect(DEFAULT_SETTINGS.enabledAdditionalTraditions).toEqual([]);
    expect(DEFAULT_SETTINGS.interpretationDisplayMode).toBe('primary');
    expect(DEFAULT_SETTINGS.standaloneTraditionId).toBeUndefined();

    expect(normalized.baseInterpretationSystem).toBe('arcana_editorial');
    expect(normalized.enabledAdditionalTraditions).toEqual([]);
    expect(normalized.interpretationDisplayMode).toBe('primary');
    expect(normalized.standaloneTraditionId).toBeUndefined();
  });

  it('1a. Keeps public ARCANA/RWS mode independent from the legacy additional-tradition comparison', async () => {
    const publicComparison = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      interpretationSystemMode: 'comparison',
    });
    expect(publicComparison.interpretationSystemMode).toBe('comparison');
    expect(publicComparison.baseInterpretationSystem).toBe('arcana_editorial');

    const publicConfig = sanitizeInterpretationConfig({
      ...publicComparison,
      interpretationDisplayMode: 'primary',
    });
    expect(publicConfig.interpretationSystemMode).toBe('comparison');
    expect(publicConfig.interpretationDisplayMode).toBe('primary');
    expect(publicConfig.enabledAdditionalTraditions).toEqual([]);

    const legacyConfig = sanitizeInterpretationConfig({
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'comparison',
    }, { showAdditionalTraditions: true });
    expect(legacyConfig.interpretationSystemMode).toBeUndefined();
    expect(legacyConfig.interpretationDisplayMode).toBe('comparison');
    expect(legacyConfig.enabledAdditionalTraditions).toEqual(['marseille']);

    const cards = await loadCardsById();
    const fool = cards['major-00-fool'];
    const snapshots = await buildCardInterpretationSnapshots(fool, 'upright', publicConfig);
    expect(snapshots.interpretationStatuses.arcana_editorial).toBe('full');
    expect(snapshots.interpretationStatuses.rws).toBe('full');
    expect(snapshots.interpretationSnapshot).toEqual(snapshots.interpretationSnapshots.arcana_editorial);
  });

  it('2. Switching base system to RWS does not alter additionals and never falls back to ARCANA for missing cards', async () => {
    const switched = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
    });
    expect(switched.baseInterpretationSystem).toBe('rws');
    expect(switched.enabledAdditionalTraditions).toEqual([]);

    // In v4.1 RWS covers High Priestess with Waite (1910) text distinct from ARCANA editorial prose
    const rwsPriestess = await getInterpretation({
      cardId: 'major_02_high_priestess',
      traditionId: 'rws',
      orientation: 'upright',
    });
    expect(rwsPriestess.status).toBe('full');
    expect(rwsPriestess.hasContent).toBe(true);

    const CARDS_BY_ID = await loadCardsById();
    const highPriestess = CARDS_BY_ID['major-02-high-priestess'];
    const arcanaEntry = await getCardInterpretationEntry(
      highPriestess,
      'upright',
      undefined,
      undefined,
      'arcana_editorial'
    );
    const rwsEntry = await getCardInterpretationEntry(
      highPriestess,
      'upright',
      undefined,
      undefined,
      'rws'
    );
    expect(rwsEntry.status).toBe('full');
    expect(rwsEntry.text.ru).not.toContain(highPriestess.uprightDetails.general.ru);
    expect(rwsEntry.text.ru).not.toBe(arcanaEntry.text.ru);

    // Unverified historical gaps (e.g. Etteilla Creation slots, Marseille Minors) stay missing with zero ARCANA fallback
    const missingEtteilla = await getInterpretation({
      cardId: 'major_02_high_priestess',
      traditionId: 'etteilla',
      orientation: 'upright',
    });
    expect(missingEtteilla.status).toBe('missing');
    expect(missingEtteilla.interpretation).toBeUndefined();
    expect(missingEtteilla.hasContent).toBe(false);

    const etteillaEntry = await getCardInterpretationEntry(
      highPriestess,
      'upright',
      undefined,
      undefined,
      'etteilla'
    );
    expect(etteillaEntry.status).toBe('missing');
    expect(etteillaEntry.text.ru).not.toContain(highPriestess.uprightDetails.general.ru);
    expect(etteillaEntry.text.ru).not.toBe(arcanaEntry.text.ru);
  });

  it('3. Enabling an additional tradition checkbox keeps baseInterpretationSystem untouched', () => {
    const settings = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['golden_dawn'],
    });
    expect(settings.baseInterpretationSystem).toBe('rws');
    expect(settings.enabledAdditionalTraditions).toEqual(['golden_dawn']);
  });

  it('4. Enabling multiple additional traditions preserves primary vs comparison separation', async () => {
    const configPrimary: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn', 'thoth', 'jungian_lens'],
      interpretationDisplayMode: 'primary',
    };
    const bundlePrimary = await getInterpretationBundle({
      cardId: 'major_00_fool',
      config: configPrimary,
      orientation: 'upright',
    });
    expect(bundlePrimary.mode).toBe('primary');
    expect(bundlePrimary.primary.tradition.id).toBe('arcana_editorial');
    expect(bundlePrimary.additionals).toHaveLength(3);

    const configComparison: InterpretationConfigSnapshot = {
      ...configPrimary,
      interpretationDisplayMode: 'comparison',
    };
    const bundleComparison = await getInterpretationBundle({
      cardId: 'major_00_fool',
      config: configComparison,
      orientation: 'upright',
    });
    expect(bundleComparison.mode).toBe('comparison');
    expect(bundleComparison.primary.tradition.id).toBe('arcana_editorial');
    expect(bundleComparison.additionals.map((a) => a.tradition.id)).toEqual([
      'golden_dawn',
      'thoth',
      'jungian_lens',
    ]);
  });

  it('5. Mode primary uses base system cleanly', async () => {
    const bundle = await getInterpretationBundle({
      cardId: 'minor_swords_03_three',
      config: {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['thoth'],
        interpretationDisplayMode: 'primary',
      },
      orientation: 'upright',
    });
    expect(bundle.mode).toBe('primary');
    expect(bundle.primary.tradition.id).toBe('rws');
    expect(bundle.primary.status).toBe('full');
    expect(resolveText(bundle.primary.interpretation?.meaning, 'en').text).toContain('Colman Smith');
  });

  it('6. Mode comparison keeps base as primary and returns distinct additional results without merged prose', async () => {
    const validBundle = await getInterpretationBundle({
      cardId: 'major_00_fool',
      config: {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['golden_dawn', 'thoth', 'jungian_lens'],
        interpretationDisplayMode: 'comparison',
      },
      orientation: 'upright',
    });
    expect(validBundle.mode).toBe('comparison');
    expect(validBundle.primary.tradition.id).toBe('arcana_editorial');
    expect(validBundle.additionals).toHaveLength(3);
    const primaryMeaning = resolveText(validBundle.primary.interpretation?.meaning, 'ru').text;
    for (const add of validBundle.additionals) {
      const addMeaning = resolveText(add.interpretation?.meaning, 'ru').text;
      expect(addMeaning).not.toBe(primaryMeaning);
      expect(addMeaning).not.toContain(primaryMeaning);
    }
    expect(validBundle.additionals[2].status).toBe('partial'); // jungian_lens is reflective partial model
  });

  it('7. Mode additional_only resolves only standaloneTraditionId and returns undefined if unset without fallback', async () => {
    const unsetBundle = await getInterpretationBundle({
      cardId: 'major_00_fool',
      config: {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['marseille'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: undefined,
      },
      orientation: 'upright',
    });
    expect(unsetBundle.mode).toBe('additional_only');
    expect(unsetBundle.standalone).toBeUndefined();

    const setBundle = await getInterpretationBundle({
      cardId: 'major_01_magician',
      config: {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['marseille'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'marseille',
      },
      orientation: 'upright',
    });
    expect(setBundle.standalone?.tradition.id).toBe('marseille');
    expect(setBundle.standalone?.status).toBe('full');
    expect(resolveText(setBundle.standalone?.interpretation?.meaning, 'ru').text).toContain('Le Bateleur');
  });

  it('8. Returning from additional_only to primary preserves baseInterpretationSystem and enabledAdditionalTraditions', () => {
    const initial = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth', 'etteilla'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'thoth',
    });
    const returned = normalizeInterpretationSettings({
      ...initial,
      interpretationDisplayMode: 'primary',
    });
    expect(returned.baseInterpretationSystem).toBe('rws');
    expect(returned.enabledAdditionalTraditions).toEqual(['thoth', 'etteilla']);
    expect(returned.interpretationDisplayMode).toBe('primary');
    expect(returned.standaloneTraditionId).toBe('thoth');
  });

  it('9. Uncovered slots in etteilla, marseille, and french_occult report status="missing" with zero ARCANA fallback', async () => {
    // Creation slot major_05_hierophant in Etteilla remains honestly missing
    const etteillaMajor5 = await getInterpretation({
      cardId: 'major_05_hierophant',
      traditionId: 'etteilla',
      orientation: 'upright',
    });
    expect(etteillaMajor5.status).toBe('missing');
    expect(etteillaMajor5.interpretation).toBeUndefined();
    expect(etteillaMajor5.hasContent).toBe(false);

    // Minor Arcana in Marseille, Etteilla, and French Occult remain honestly missing
    for (const traditionId of ['etteilla', 'marseille', 'french_occult'] as const) {
      const res = await getInterpretation({
        cardId: 'minor_wands_05_five',
        traditionId,
        orientation: 'upright',
      });
      expect(res.status).toBe('missing');
      expect(res.interpretation).toBeUndefined();
      expect(res.hasContent).toBe(false);
    }

    // Covered Major Arcana in RWS & Marseille return full Waite/Marseille content
    for (const traditionId of ['rws', 'marseille'] as const) {
      const covered = await getInterpretation({
        cardId: 'major_05_hierophant',
        traditionId,
        orientation: 'upright',
      });
      expect(covered.status).toBe('full');
      expect(covered.hasContent).toBe(true);
    }
  });

  it('10. Traditions with supportsReversed=false return unsupported_reversal strictly', async () => {
    for (const traditionId of ['golden_dawn', 'marseille', 'thoth', 'french_occult'] as const) {
      const res = await getInterpretation({
        cardId: 'major_00_fool',
        traditionId,
        orientation: 'reversed',
      });
      expect(res.status).toBe('unsupported_reversal');
      expect(res.reversalUnsupported).toBe(true);
      expect(res.interpretation).toBeUndefined();
      expect(res.hasContent).toBe(false);
    }
  });

  it('11. Isolates deck symbolism strictly by deckId and includeGeneral flag', async () => {
    const marseilleSymbols = await getSymbolism('major_01_magician', 'deck_marseille_conver');
    expect(marseilleSymbols.some((s) => s.deckId === 'deck_arcana_rws')).toBe(false);
    expect(marseilleSymbols.some((s) => s.deckId === 'deck_rws_1909')).toBe(false);

    const marseilleStrict = await getSymbolism('major_01_magician', 'deck_marseille_conver', {
      includeGeneral: false,
    });
    expect(marseilleStrict.length).toBeGreaterThan(0);
    expect(
      marseilleStrict.every((s) => s.scope === 'deck_specific' && s.deckId === 'deck_marseille_conver')
    ).toBe(true);

    const unknownDeckStrict = await getSymbolism('major_01_magician', 'deck_unknown_test', {
      includeGeneral: false,
    });
    expect(unknownDeckStrict).toEqual([]);

    const rwsStrict = await getSymbolism('major_01_magician', 'deck_arcana_rws', {
      includeGeneral: false,
    });
    expect(rwsStrict.length).toBeGreaterThan(0);
    expect(rwsStrict.every((s) => s.scope === 'deck_specific' && s.deckId === 'deck_arcana_rws')).toBe(
      true
    );
  });

  it('12. Isolates correspondences strictly by traditionId without leaking arcana_editorial', async () => {
    const emperorThoth = await getCorrespondences('major_04_emperor', 'thoth');
    expect(emperorThoth.length).toBeGreaterThan(0);
    expect(emperorThoth.every((c) => c.traditionId === 'thoth')).toBe(true);
    expect(emperorThoth.some((c) => c.kind === 'hebrew_letter' && c.letterName === 'Tzaddi')).toBe(true);
    expect(emperorThoth.some((c) => c.kind === 'elemental')).toBe(false);

    const foolMarseille = await getCorrespondences('major_00_fool', 'marseille');
    expect(foolMarseille).toEqual([]);
  });

  it('13. Isolates psychology profiles strictly between arcana_editorial (78) and jungian_lens (78 v4.2)', async () => {
    expect(await getPsychologyProfile('major_00_fool', 'rws')).toBeUndefined();
    expect(await getPsychologyProfile('major_00_fool', 'marseille')).toBeUndefined();
    expect(await getPsychologyProfile('major_00_fool', 'golden_dawn')).toBeUndefined();
    expect(await getPsychologyProfile('major_00_fool', 'thoth')).toBeUndefined();
    expect(await getPsychologyProfile('major_00_fool', 'etteilla')).toBeUndefined();
    expect(await getPsychologyProfile('major_00_fool', 'french_occult')).toBeUndefined();

    const editorialMajor = await getPsychologyProfile('major_00_fool', 'arcana_editorial');
    const jungianMajor = await getPsychologyProfile('major_00_fool', 'jungian_lens');
    expect(editorialMajor).toBeDefined();
    expect(jungianMajor).toBeDefined();
    expect(editorialMajor?.traditionId).toBe('arcana_editorial');
    expect(jungianMajor?.traditionId).toBe('jungian_lens');
    expect(editorialMajor?.id).not.toBe(jungianMajor?.id);
    expect(editorialMajor?.claimRefs).toEqual(['claim-editorial-core']);
    expect(jungianMajor?.claimRefs).toEqual(['claim-jungian-lens-disclaimer']);

    // Minor Arcana in v4.2 exist in both arcana_editorial and jungian_lens as distinct profiles
    const editorialMinor = await getPsychologyProfile('minor_swords_03_three', 'arcana_editorial');
    const jungianMinor = await getPsychologyProfile('minor_swords_03_three', 'jungian_lens');
    expect(editorialMinor).toBeDefined();
    expect(jungianMinor).toBeDefined();
    expect(editorialMinor?.traditionId).toBe('arcana_editorial');
    expect(jungianMinor?.traditionId).toBe('jungian_lens');
    expect(jungianMinor?.id).not.toBe(editorialMinor?.id);
    expect(jungianMinor?.editorialStatus).toBe('review');
  });

  it('14. Preserves trilingual RU/UK/EN texts across traditions, status badges, and snapshot entries', async () => {
    const locales = ['ru', 'uk', 'en'] as const;
    for (const loc of locales) {
      expect(UI_COPY[loc].interpretationSystem.statusBadges.full.length).toBeGreaterThan(3);
      expect(UI_COPY[loc].interpretationSystem.statusBadges.partial.length).toBeGreaterThan(3);
      expect(UI_COPY[loc].interpretationSystem.statusBadges.missing.length).toBeGreaterThan(3);
      expect(
        UI_COPY[loc].interpretationSystem.statusBadges.unsupported_reversal.length
      ).toBeGreaterThan(3);

      const jungian = getTradition('jungian_lens')!;
      expect(resolveText(jungian.name, loc).text.length).toBeGreaterThan(5);
      expect(resolveText(jungian.limitations, loc).text.length).toBeGreaterThan(10);
      expect(resolveText(jungian.differenceFromBase, loc).text.length).toBeGreaterThan(10);
    }

    const CARDS_BY_ID = await loadCardsById();
    const fool = CARDS_BY_ID['major-00-fool'];
    const thothEntry = await getCardInterpretationEntry(fool, 'upright', undefined, undefined, 'thoth');
    expect(thothEntry.text.ru.length).toBeGreaterThan(15);
    expect(thothEntry.text.uk.length).toBeGreaterThan(15);
    expect((thothEntry.text.en ?? '').length).toBeGreaterThan(15);
  });

  it('15. Migrates legacy preferredTradition cleanly and persists settings round-trip', async () => {
    const migratedRws = normalizeInterpretationSettings({
      preferredTradition: 'rws',
    });
    expect(migratedRws.baseInterpretationSystem).toBe('rws');
    expect(migratedRws.enabledAdditionalTraditions).toEqual([]);
    expect(migratedRws.interpretationDisplayMode).toBe('primary');

    const migratedGd = normalizeInterpretationSettings({
      preferredTradition: 'golden_dawn',
    });
    expect(migratedGd.baseInterpretationSystem).toBe('arcana_editorial');
    expect(migratedGd.enabledAdditionalTraditions).toEqual(['golden_dawn']);
    expect(migratedGd.standaloneTraditionId).toBe('golden_dawn');
    expect(migratedGd.interpretationDisplayMode).toBe('primary');

    const customSettings: UserSettings = {
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'marseille',
    };
    await saveSettings(customSettings);
    const loaded = await loadSettings({ showAdditionalTraditions: true });
    expect(loaded.baseInterpretationSystem).toBe('rws');
    expect(loaded.enabledAdditionalTraditions).toEqual(['marseille', 'jungian_lens']);
    expect(loaded.interpretationDisplayMode).toBe('comparison');
    expect(loaded.standaloneTraditionId).toBe('marseille');
  });

  it('16. Builds multi-snapshot interpretationSnapshots & statuses without ARCANA leakage', async () => {
    const CARDS_BY_ID = await loadCardsById();
    const highPriestess = CARDS_BY_ID['major-02-high-priestess'];
    const comparisonSnap = await buildCardInterpretationSnapshots(highPriestess, 'upright', {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille', 'jungian_lens', 'etteilla'],
      interpretationDisplayMode: 'comparison',
    });

    expect(comparisonSnap.interpretationStatuses.rws).toBe('full');
    expect(comparisonSnap.interpretationStatuses.marseille).toBe('full');
    expect(comparisonSnap.interpretationStatuses.jungian_lens).toBe('partial');
    expect(comparisonSnap.interpretationStatuses.etteilla).toBe('missing');
    expect(comparisonSnap.interpretationSnapshots.rws.ru).not.toContain(
      highPriestess.uprightDetails.general.ru
    );
    expect(comparisonSnap.interpretationSnapshots.etteilla.ru).not.toContain(
      highPriestess.uprightDetails.general.ru
    );
    expect(comparisonSnap.interpretationSnapshot.ru).toBe(
      comparisonSnap.interpretationSnapshots.rws.ru
    );

    const wands5 = CARDS_BY_ID['wands-05-five'];
    const marseilleMinorSnap = await buildCardInterpretationSnapshots(wands5, 'upright', {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'comparison',
    });
    expect(marseilleMinorSnap.interpretationStatuses.marseille).toBe('missing');
    expect(marseilleMinorSnap.interpretationSnapshots.marseille.ru).not.toContain(
      wands5.uprightDetails.general.ru
    );

    const magician = CARDS_BY_ID['major-01-magician'];
    const standaloneSnap = await buildCardInterpretationSnapshots(magician, 'upright', {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'marseille',
    });
    expect(standaloneSnap.interpretationStatuses.marseille).toBe('full');
    expect(standaloneSnap.interpretationSnapshot.ru).toContain('Le Bateleur');
  });

  it('17. Keeps History readings isolated from Profile edits and preserves legacy readings intact', async () => {
    const legacyReading: ReadingRecord = {
      id: 'history-legacy-1',
      kind: 'daily',
      spreadId: 'daily-card',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
      traditionId: 'arcana_editorial',
      cards: [
        {
          positionId: 'daily-1',
          positionKey: 'general',
          positionName: { ru: 'Фокус дня', uk: 'Фокус дня' },
          positionDescription: { ru: 'Описание', uk: 'Опис' },
          cardId: 'major-0',
          cardName: { ru: 'Шут', uk: 'Блазень' },
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: {
            ru: 'Сохраненный старый снимок Шута',
            uk: 'Збережений старий знімок Блазня',
          },
        },
      ],
      note: 'Личная заметка из прошлого расклада',
      tags: ['архив'],
      isFavorite: false,
      createdAt: '2026-02-01T08:00:00.000Z',
      updatedAt: '2026-02-01T08:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };

    const { migrated } = await migrateLegacyReadings([legacyReading]);
    expect(migrated[0].cards[0].interpretationSnapshot.ru).toBe('Сохраненный старый снимок Шута');
    expect(migrated[0].note).toBe('Личная заметка из прошлого расклада');
    expect(migrated[0].tags).toEqual(['архив']);

    await upsertReading(legacyReading, false);
    // Changing active user settings must NOT rewrite saved historical readings
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['etteilla'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'etteilla',
    });

    const loadedReadings = await loadReadings();
    expect(loadedReadings).toHaveLength(1);
    expect(loadedReadings[0].cards[0].interpretationSnapshot.ru).toBe(
      'Сохраненный старый снимок Шута'
    );
    expect(loadedReadings[0].interpretationConfig).toBeUndefined();
  });

  it('18. Preserves two-level settings and multi-snapshot readings across export & import', async () => {
    const richSettings: UserSettings = {
      ...DEFAULT_SETTINGS,
      locale: 'uk',
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['golden_dawn', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'jungian_lens',
    };
    await saveSettings(richSettings);

    const CARDS_BY_ID = await loadCardsById();
    const fool = CARDS_BY_ID['major-00-fool'];
    const snap = await buildCardInterpretationSnapshots(fool, 'upright', {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['golden_dawn', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
    });

    const reading: ReadingRecord = {
      id: 'reading-export-1',
      kind: 'daily',
      spreadId: 'daily-card',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
      traditionId: 'rws',
      interpretationConfig: {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['golden_dawn', 'jungian_lens'],
        interpretationDisplayMode: 'comparison',
      },
      cards: [
        {
          positionId: 'daily-1',
          positionKey: 'general',
          positionName: { ru: 'Фокус дня', uk: 'Фокус дня' },
          positionDescription: { ru: 'Фокус', uk: 'Фокус' },
          cardId: fool.id,
          cardName: fool.name,
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: snap.interpretationSnapshot,
          interpretationSnapshots: snap.interpretationSnapshots,
          interpretationStatuses: snap.interpretationStatuses,
        },
      ],
      note: 'Проверка экспорта',
      tags: ['rws'],
      isFavorite: true,
      createdAt: '2026-03-01T12:00:00.000Z',
      updatedAt: '2026-03-01T12:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };
    await upsertReading(reading, false);

    const exportedJson = await exportAllLocalData({ showAdditionalTraditions: true });

    // Reset state in fresh storage and re-import
    vi.stubGlobal('window', { localStorage: createMemoryStorage() });
    const imported = await importLocalData(exportedJson, { showAdditionalTraditions: true });
    expect(imported.readingsCount).toBe(1);
    expect(imported.settings?.baseInterpretationSystem).toBe('rws');
    expect(imported.settings?.enabledAdditionalTraditions).toEqual([
      'golden_dawn',
      'jungian_lens',
    ]);
    expect(imported.settings?.interpretationDisplayMode).toBe('comparison');
    expect(imported.settings?.standaloneTraditionId).toBe('jungian_lens');

    const restoredReadings = await loadReadings();
    expect(restoredReadings[0].interpretationConfig?.baseInterpretationSystem).toBe('rws');
    expect(restoredReadings[0].cards[0].interpretationStatuses?.golden_dawn).toBe('full');
    expect(restoredReadings[0].cards[0].interpretationStatuses?.jungian_lens).toBe('partial');
  });

  it('19. Supports reading synthesis across all 8 traditions with supportsReversed rules and comparison isolation', async () => {
    expect(isSynthesisSupportedForTradition('arcana_editorial')).toBe(true);
    expect(isSynthesisSupportedForTradition('rws')).toBe(true);

    const additionals: AdditionalTraditionId[] = [
      'golden_dawn',
      'marseille',
      'thoth',
      'etteilla',
      'french_occult',
      'jungian_lens',
    ];
    const sampleCards = [
      { cardId: 'major-00-fool', orientation: 'reversed' as const, revealOrder: 1 },
      { cardId: 'major-11-justice', orientation: 'upright' as const, revealOrder: 2 },
    ];

    for (const tradId of additionals) {
      expect(isSynthesisSupportedForTradition(tradId)).toBe(true);
      const synth = await synthesizeReading(sampleCards, {
        traditionId: tradId,
        contextKey: 'choices',
      });
      expect(synth).toBeDefined();
      expect(synth?.summary.ru.length).toBeGreaterThan(10);
      expect(synth?.summary.uk.length).toBeGreaterThan(10);
      expect(synth?.summary.en && synth.summary.en.length).toBeGreaterThan(10);
      if (tradId === 'etteilla' || tradId === 'jungian_lens') {
        expect(synth?.orientationInteractions.length).toBeGreaterThan(0);
      } else {
        expect(synth?.orientationInteractions).toEqual([]);
      }
    }

    const rwsComparison = await synthesizeReading(sampleCards, {
      traditionId: 'rws',
      additionalTraditions: ['thoth'],
      contextKey: 'choices',
    });
    expect(rwsComparison?.keyCombinations).toHaveLength(0);
    expect(rwsComparison?.additionalCombinations?.map((c) => c.ruleId)).toContain(
      'combo-v42-01-fool-justice'
    );
    expect(rwsComparison?.summary.ru).not.toContain('Особое сочетание расклада');

    expect(await synthesizeReading(sampleCards, { traditionId: 'arcana_editorial' })).toBeDefined();
    expect(await synthesizeReading(sampleCards, { traditionId: 'rws' })).toBeDefined();
  });

  it('20. Reports exact real card coverage across all 8 traditions via getTraditionCoverage', async () => {
    const expected: Record<
      TraditionId,
      { full: number; partial: number; missing: number; revFull: number; revPartial: number }
    > = {
      arcana_editorial: { full: 78, partial: 0, missing: 0, revFull: 78, revPartial: 0 },
      rws: { full: 78, partial: 0, missing: 0, revFull: 78, revPartial: 0 },
      golden_dawn: { full: 78, partial: 0, missing: 0, revFull: 0, revPartial: 0 },
      marseille: { full: 22, partial: 0, missing: 56, revFull: 0, revPartial: 0 },
      thoth: { full: 78, partial: 0, missing: 0, revFull: 0, revPartial: 0 },
      etteilla: { full: 16, partial: 0, missing: 62, revFull: 16, revPartial: 0 },
      french_occult: { full: 22, partial: 0, missing: 56, revFull: 0, revPartial: 0 },
      jungian_lens: { full: 0, partial: 78, missing: 0, revFull: 0, revPartial: 78 },
    };

    for (const [tradId, counts] of Object.entries(expected) as Array<
      [TraditionId, (typeof expected)[TraditionId]]
    >) {
      const cov = await getTraditionCoverage(tradId);
      expect(cov.totalCards).toBe(78);
      expect(cov.fullCount).toBe(counts.full);
      expect(cov.partialCount).toBe(counts.partial);
      expect(cov.missingCount).toBe(counts.missing);
      expect(cov.reversedFullCount).toBe(counts.revFull);
      expect(cov.reversedPartialCount).toBe(counts.revPartial);
    }

    const rwsWithDeck = await getTraditionCoverage('rws', 'deck_arcana_rws');
    expect(rwsWithDeck.fullCount).toBe(78);
    expect(rwsWithDeck.partialCount).toBe(0);
    expect(rwsWithDeck.missingCount).toBe(0);
  });

  it('21. Task 1 — Prevents deck_specific symbolism leakage when deckId is omitted or mismatched', async () => {
    const withoutDeck = await getSymbolism('major_01_magician');
    expect(withoutDeck.some((s) => s.scope === 'editorial_general')).toBe(true);
    expect(withoutDeck.some((s) => s.scope === 'deck_specific')).toBe(false);

    const rwsNoDeckInterp = await getInterpretation({
      cardId: 'major_01_magician',
      traditionId: 'rws',
      orientation: 'upright',
    });
    expect(rwsNoDeckInterp.symbolism).toEqual([]);
    expect(rwsNoDeckInterp.status).toBe('full');
    expect(rwsNoDeckInterp.hasContent).toBe(true);

    const rwsWithMatchingDeck = await getInterpretation({
      cardId: 'major_01_magician',
      traditionId: 'rws',
      orientation: 'upright',
      deckId: 'deck_arcana_rws',
    });
    expect(rwsWithMatchingDeck.symbolism.some((s) => s.deckId === 'deck_arcana_rws')).toBe(true);
    expect(rwsWithMatchingDeck.status).toBe('full');

    const otherDeck = await getSymbolism('major_01_magician', 'deck_marseille_conver');
    expect(otherDeck.some((s) => s.deckId === 'deck_arcana_rws')).toBe(false);
    expect(otherDeck.some((s) => s.deckId === 'deck_rws_1909')).toBe(false);
    const marseilleStrict = await getSymbolism('major_01_magician', 'deck_marseille_conver', {
      includeGeneral: false,
    });
    expect(marseilleStrict.length).toBeGreaterThan(0);
    expect(
      marseilleStrict.every((s) => s.scope === 'deck_specific' && s.deckId === 'deck_marseille_conver')
    ).toBe(true);
    expect(
      await getSymbolism('major_01_magician', 'deck_unknown_test', { includeGeneral: false })
    ).toEqual([]);
  });

  it('22. Task 2 — Verifies full 78 vs 78 separation of arcana_editorial and jungian_lens psychology profiles', async () => {
    const ALL_CARDS = await loadAllCards();
    for (const card of ALL_CARDS) {
      const editorial = await getPsychologyProfile(card.id, 'arcana_editorial');
      const jungian = await getPsychologyProfile(card.id, 'jungian_lens');
      expect(editorial).toBeDefined();
      expect(editorial?.traditionId).toBe('arcana_editorial');
      expect(jungian).toBeDefined();
      expect(jungian?.traditionId).toBe('jungian_lens');
      expect(jungian?.id).not.toBe(editorial?.id);
      expect(resolveText(jungian?.motivation, 'ru').text).not.toBe(
        resolveText(editorial?.motivation, 'ru').text
      );
      expect(resolveText(jungian?.epistemicNote, 'ru').text).not.toBe(
        resolveText(editorial?.epistemicNote, 'ru').text
      );

      if (card.arcanaType === 'minor') {
        expect(jungian?.editorialStatus).toBe('review');
      }
      expect(await getPsychologyProfile(card.id, 'rws')).toBeUndefined();
      expect(await getPsychologyProfile(card.id, 'marseille')).toBeUndefined();
    }
  });

  it('23. Task 3 — Guarantees English UI never leaks Russian fallback text while keeping RU/UK aligned', async () => {
    const cyrillicPattern = /[а-яА-ЯёЁіїєґІЇЄҐ]/;
    const { allCards: ALL_CARDS, cardsById: CARDS_BY_ID } = await loadCardsCatalog();

    for (const card of ALL_CARDS) {
      for (const orientation of ['upright', 'reversed'] as const) {
        const entry = await getCardInterpretationEntry(
          card,
          orientation,
          undefined,
          undefined,
          'arcana_editorial'
        );
        expect(entry.text.en).toBeTruthy();
        expect(cyrillicPattern.test(entry.text.en ?? '')).toBe(false);

        const details = orientation === 'upright' ? card.uprightDetails : card.reversedDetails;
        expect(entry.text.ru).toContain(details.general.ru);
        expect(entry.text.uk).toContain(details.general.uk);

        const explicitFallback = buildEditorialEnglishFallback(card, orientation);
        expect(cyrillicPattern.test(explicitFallback)).toBe(false);
        expect(explicitFallback).toContain(card.name.en ?? card.slug);
      }
    }

    const rwsCard =
      CARDS_BY_ID['swords-03-three'] ??
      ALL_CARDS.find((c) => c.suit === 'swords' && c.number === 3)!;
    const snap = await buildCardInterpretationSnapshots(rwsCard, 'upright', {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['golden_dawn', 'thoth', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
    });
    for (const locText of Object.values(snap.interpretationSnapshots)) {
      expect(cyrillicPattern.test(locText.en ?? '')).toBe(false);
    }
  });

  it('24. Task 4 — Evaluates completeness honestly from real field content rather than mere object presence', () => {
    const rws = getTradition('rws')!;
    const arcana = getTradition('arcana_editorial')!;
    const gd = getTradition('golden_dawn')!;
    const jungian = getTradition('jungian_lens')!;

    const sampleLoc = makeLocalizedV4({ ru: 'Текст', uk: 'Текст', en: 'Text' });
    const emptyLoc = makeLocalizedV4({ ru: '', uk: '', en: '' });

    const incompleteRws: Interpretation = {
      id: 'test-rws-incomplete',
      cardId: 'major_00_fool',
      traditionId: 'rws',
      orientation: 'upright',
      meaning: sampleLoc,
      advice: emptyLoc,
      light: sampleLoc,
      shadow: sampleLoc,
      warning: sampleLoc,
      motivation: sampleLoc,
      fears: sampleLoc,
      needs: sampleLoc,
      resources: sampleLoc,
      limitations: sampleLoc,
      behavior: sampleLoc,
      reflectionQuestions: [],
      possibleActions: [],
      contexts: {},
      claimRefs: ['claim-rws-core'],
    };

    expect(
      evaluateInterpretationCompleteness({
        tradition: rws,
        orientation: 'upright',
        interpretation: incompleteRws,
        correspondences: [],
        symbolism: [],
      })
    ).toBe('partial');

    const completeRws: Interpretation = {
      ...incompleteRws,
      advice: sampleLoc,
    };
    expect(
      evaluateInterpretationCompleteness({
        tradition: rws,
        orientation: 'upright',
        interpretation: completeRws,
        correspondences: [],
        symbolism: [],
      })
    ).toBe('full');

    // arcana_editorial requires all 4 main contexts and reflectionQuestions
    const arcanaMissingSpheres: Interpretation = {
      ...completeRws,
      traditionId: 'arcana_editorial',
      contexts: { general: sampleLoc },
      reflectionQuestions: [sampleLoc],
    };
    expect(
      evaluateInterpretationCompleteness({
        tradition: arcana,
        orientation: 'upright',
        interpretation: arcanaMissingSpheres,
        correspondences: [],
        symbolism: [],
      })
    ).toBe('partial');

    // golden_dawn requires both full prose and correspondences
    expect(
      evaluateInterpretationCompleteness({
        tradition: gd,
        orientation: 'upright',
        interpretation: { ...completeRws, traditionId: 'golden_dawn' },
        correspondences: [],
        symbolism: [],
      })
    ).toBe('partial');

    // jungian_lens is strictly a reflective lens ('partial'), never 'full'
    expect(
      evaluateInterpretationCompleteness({
        tradition: jungian,
        orientation: 'upright',
        interpretation: { ...completeRws, traditionId: 'jungian_lens' },
        correspondences: [],
        symbolism: [],
      })
    ).toBe('partial');

    // Reversed on non-reversed tradition always returns unsupported_reversal
    expect(
      evaluateInterpretationCompleteness({
        tradition: gd,
        orientation: 'reversed',
        interpretation: completeRws,
        correspondences: [],
        symbolism: [],
      })
    ).toBe('unsupported_reversal');
  });

  it('25. Task 5 — Synchronizes enabledAdditionalTraditions, standaloneTraditionId, and additional_only on uncheck & reload', async () => {
    let state: UserSettings = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth', 'marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'thoth',
    });

    // Unchecking the active standalone switches standaloneTraditionId to remaining enabled one ('marseille')
    state = toggleAdditionalTraditionSetting(state, 'thoth');
    expect(state.baseInterpretationSystem).toBe('rws');
    expect(state.enabledAdditionalTraditions).toEqual(['marseille']);
    expect(state.standaloneTraditionId).toBe('marseille');
    expect(state.interpretationDisplayMode).toBe('additional_only');

    // Unchecking the last remaining additional clears standaloneTraditionId and exits additional_only -> primary
    state = toggleAdditionalTraditionSetting(state, 'marseille');
    expect(state.baseInterpretationSystem).toBe('rws');
    expect(state.enabledAdditionalTraditions).toEqual([]);
    expect(state.standaloneTraditionId).toBeUndefined();
    expect(state.interpretationDisplayMode).toBe('primary');

    // Selecting a standalone tradition from picker auto-enables it in enabledAdditionalTraditions
    state = selectStandaloneTraditionSetting(
      { ...state, interpretationDisplayMode: 'additional_only' },
      'golden_dawn'
    );
    expect(state.enabledAdditionalTraditions).toEqual(['golden_dawn']);
    expect(state.standaloneTraditionId).toBe('golden_dawn');

    // Normalization & persistence repair stale standaloneTraditionId pointing to a disabled tradition
    await saveSettings({
      ...state,
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'golden_dawn',
    });
    const reloaded = await loadSettings({ showAdditionalTraditions: true });
    expect(reloaded.enabledAdditionalTraditions).toEqual([]);
    expect(reloaded.standaloneTraditionId).toBeUndefined();
    expect(reloaded.interpretationDisplayMode).toBe('primary');
  });
});

describe('ARCANA Independent Encyclopedia Review Mode vs Global Settings', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: mockStorage,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('1. Changing base system in Encyclopedia (ARCANA <-> RWS) does not mutate global interpretationConfig', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'comparison',
    });

    const savedReview = saveEncyclopediaReviewConfig(
      {
        ...DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG,
        baseInterpretationSystem: 'rws',
      },
      { showAdditionalTraditions: true }
    );
    expect(savedReview.baseInterpretationSystem).toBe('rws');

    const globalSettings = await loadSettings({ showAdditionalTraditions: true });
    expect(globalSettings.baseInterpretationSystem).toBe('arcana_editorial');
    expect(globalSettings.enabledAdditionalTraditions).toEqual(['golden_dawn']);
    expect(globalSettings.interpretationDisplayMode).toBe('comparison');
  });

  it('2. Selecting additional traditions in Encyclopedia does not mutate global enabledAdditionalTraditions', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'primary',
    });

    let review = loadEncyclopediaReviewConfig({ showAdditionalTraditions: true });
    review = toggleEncyclopediaAdditionalTradition(review, 'thoth');
    review = toggleEncyclopediaAdditionalTradition(review, 'jungian_lens');
    saveEncyclopediaReviewConfig(review, { showAdditionalTraditions: true });

    expect(
      loadEncyclopediaReviewConfig({ showAdditionalTraditions: true }).enabledAdditionalTraditions
    ).toEqual(['thoth', 'jungian_lens']);
    const globalSettings = await loadSettings({ showAdditionalTraditions: true });
    expect(globalSettings.enabledAdditionalTraditions).toEqual(['marseille']);
  });

  it('3. Selecting a standalone review tradition in Encyclopedia additional_only does not mutate global standaloneTraditionId', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'golden_dawn',
    });

    const review = selectEncyclopediaStandaloneTradition(
      {
        ...loadEncyclopediaReviewConfig({ showAdditionalTraditions: true }),
        interpretationDisplayMode: 'additional_only',
      },
      'etteilla'
    );
    saveEncyclopediaReviewConfig(review, { showAdditionalTraditions: true });

    expect(
      loadEncyclopediaReviewConfig({ showAdditionalTraditions: true }).standaloneTraditionId
    ).toBe('etteilla');
    const globalSettings = await loadSettings({ showAdditionalTraditions: true });
    expect(globalSettings.standaloneTraditionId).toBe('golden_dawn');
    expect(globalSettings.enabledAdditionalTraditions).toEqual(['golden_dawn']);
  });

  it('4. Switching display mode in Encyclopedia does not change global interpretationDisplayMode', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth'],
      interpretationDisplayMode: 'primary',
    });

    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['thoth', 'marseille'],
        interpretationDisplayMode: 'comparison',
        standaloneTraditionId: 'thoth',
      },
      { showAdditionalTraditions: true }
    );
    expect(
      loadEncyclopediaReviewConfig({ showAdditionalTraditions: true }).interpretationDisplayMode
    ).toBe('comparison');

    const globalSettings = await loadSettings({ showAdditionalTraditions: true });
    expect(globalSettings.interpretationDisplayMode).toBe('primary');
    expect(globalSettings.baseInterpretationSystem).toBe('rws');
  });

  it('5. Daily continues using global interpretationConfig from Profile settings', async () => {
    const globalSettings: UserSettings = {
      ...DEFAULT_SETTINGS,
      locale: 'ru',
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'comparison',
    };
    await saveSettings(globalSettings);

    // Mutate Encyclopedia review config to completely different setup (RWS + additional_only)
    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['etteilla'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'etteilla',
      },
      { showAdditionalTraditions: true }
    );

    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const globalConfig = extractInterpretationConfig(
      await loadSettings({ showAdditionalTraditions: true }),
      { showAdditionalTraditions: true }
    );
    const fool = CARDS_BY_ID['major-00-fool'];
    const snap = await buildCardInterpretationSnapshots(fool, 'upright', globalConfig, 'general');

    const todayReading: ReadingRecord = {
      id: 'daily-isolation-check',
      kind: 'daily',
      spreadId: 'daily-card',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
      dailyCategory: 'general',
      localDate: '2026-12-07',
      traditionId: globalConfig.baseInterpretationSystem,
      interpretationConfig: globalConfig,
      cards: [
        {
          positionId: 'daily-1',
          positionKey: 'general',
          positionName: { ru: 'Общий фон дня', uk: 'Загальний фон дня' },
          positionDescription: { ru: 'Фокус дня', uk: 'Фокус дня' },
          cardId: fool.id,
          cardName: fool.name,
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: snap.interpretationSnapshot,
          interpretationSnapshots: snap.interpretationSnapshots,
          interpretationStatuses: snap.interpretationStatuses,
        },
      ],
      note: '',
      tags: ['daily'],
      isFavorite: false,
      createdAt: '2026-12-07T08:00:00.000Z',
      updatedAt: '2026-12-07T08:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToStaticMarkup(
      React.createElement(AdditionalTraditionsUiContext.Provider, {
        value: true,
        children: React.createElement(DailyView, {
          locale: 'ru',
          allowReversed: true,
          interpretationConfig: globalConfig,
          localDate: '2026-12-07',
          todayReadings: [todayReading],
          syncEnabled: false,
          onSaveReading: async () => {},
          onBack: () => {},
        }),
      })
    );
    consoleErrorSpy.mockRestore();

    expect(html).toContain(UI_COPY.ru.interpretationSystem.primarySectionHeading);
    expect(html).toContain(resolveText(getTradition('golden_dawn')!.name, 'ru').text);
    expect(html).not.toContain(resolveText(getTradition('etteilla')!.name, 'ru').text);
  });

  it('6. Solar continues using global interpretationConfig from Profile settings', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth'],
      interpretationDisplayMode: 'comparison',
    });
    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['jungian_lens'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'jungian_lens',
      },
      { showAdditionalTraditions: true }
    );

    const { allCards: ALL_CARDS, cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const globalConfig = extractInterpretationConfig(
      await loadSettings({ showAdditionalTraditions: true }),
      { showAdditionalTraditions: true }
    );
    const swords3 = CARDS_BY_ID['swords-03-three'] ?? ALL_CARDS.find((c) => c.suit === 'swords' && c.number === 3)!;
    const fool = CARDS_BY_ID['major-00-fool'];
    const snap = await buildCardInterpretationSnapshots(fool, 'upright', globalConfig, 'month_1');
    const synthesis = await synthesizeReading(
      [
        { cardId: fool.id, orientation: 'upright', revealOrder: 1 },
        { cardId: swords3.id, orientation: 'upright', revealOrder: 2 },
      ],
      { traditionId: globalConfig.baseInterpretationSystem }
    );

    expect(globalConfig.baseInterpretationSystem).toBe('rws');
    expect(synthesis).toBeDefined();
    expect(snap.interpretationStatuses.rws).toBe('full');
    expect(snap.interpretationStatuses.thoth).toBe('full');
    expect(snap.interpretationStatuses.jungian_lens).toBeUndefined();

    await warmCardInterpretationBlocks({
      locale: 'ru',
      config: globalConfig,
      orientation: 'upright',
      card: fool,
      cardId: fool.id,
      showAdditionalTraditions: true,
    });
    const html = renderToStaticMarkup(
      React.createElement(CardInterpretationBlocks, {
        locale: 'ru',
        config: globalConfig,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
        showAdditionalTraditions: true,
      })
    );
    expect(html).toContain(resolveText(getTradition('rws')!.name, 'ru').text);
    expect(html).toContain(resolveText(getTradition('thoth')!.name, 'ru').text);
    expect(html).not.toContain(resolveText(getTradition('jungian_lens')!.name, 'ru').text);
  });

  it('7. Spreads continue using global interpretationConfig from Profile settings', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'marseille',
    });
    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['golden_dawn'],
        interpretationDisplayMode: 'comparison',
      },
      { showAdditionalTraditions: true }
    );

    const CARDS_BY_ID = await loadCardsById();
    const globalConfig = extractInterpretationConfig(
      await loadSettings({ showAdditionalTraditions: true }),
      { showAdditionalTraditions: true }
    );
    const magician = CARDS_BY_ID['major-01-magician'];
    const snap = await buildCardInterpretationSnapshots(magician, 'upright', globalConfig, 'present');

    expect(snap.interpretationSnapshot.ru).toContain('Le Bateleur');
    await warmCardInterpretationBlocks({
      locale: 'ru',
      config: globalConfig,
      orientation: 'upright',
      card: magician,
      cardId: magician.id,
      showAdditionalTraditions: true,
    });
    const html = renderToStaticMarkup(
      React.createElement(CardInterpretationBlocks, {
        locale: 'ru',
        config: globalConfig,
        orientation: 'upright',
        card: magician,
        cardId: magician.id,
        showAdditionalTraditions: true,
      })
    );
    expect(html).toContain(resolveText(getTradition('marseille')!.name, 'ru').text);
    expect(html).not.toContain(resolveText(getTradition('golden_dawn')!.name, 'ru').text);
  });

  it('8. Exiting Encyclopedia leaves global settings completely unchanged', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn', 'thoth'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'thoth',
    });
    const beforeSnapshot = extractInterpretationConfig(
      await loadSettings({ showAdditionalTraditions: true }),
      { showAdditionalTraditions: true }
    );
    await loadCardsCatalog();

    // Render EncyclopediaView, mutate review state, then exit/unmount
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const encHtml = renderToStaticMarkup(
      React.createElement(EncyclopediaView, {
        locale: 'ru',
        onBack: () => {},
      })
    );
    consoleErrorSpy.mockRestore();
    expect(encHtml).toContain(UI_COPY.ru.encyclopedia.title);

    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['etteilla'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'etteilla',
      },
      { showAdditionalTraditions: true }
    );

    const afterSnapshot = extractInterpretationConfig(
      await loadSettings({ showAdditionalTraditions: true }),
      { showAdditionalTraditions: true }
    );
    expect(afterSnapshot).toEqual(beforeSnapshot);
  });

  it('9. Saving and restoring Encyclopedia local review state never alters Profile settings or exports', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    });

    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['golden_dawn', 'marseille', 'jungian_lens'],
        interpretationDisplayMode: 'comparison',
        standaloneTraditionId: 'marseille',
      },
      { showAdditionalTraditions: true }
    );

    const rawReview = window.localStorage.getItem(ENCYCLOPEDIA_REVIEW_STORAGE_KEY);
    expect(rawReview).toBeTruthy();

    const restoredReview = loadEncyclopediaReviewConfig({ showAdditionalTraditions: true });
    expect(restoredReview.baseInterpretationSystem).toBe('rws');
    expect(restoredReview.enabledAdditionalTraditions).toEqual([
      'golden_dawn',
      'marseille',
      'jungian_lens',
    ]);
    expect(restoredReview.interpretationDisplayMode).toBe('comparison');

    const profileSettings = await loadSettings({ showAdditionalTraditions: true });
    expect(profileSettings.baseInterpretationSystem).toBe('arcana_editorial');
    expect(profileSettings.enabledAdditionalTraditions).toEqual([]);
    expect(profileSettings.interpretationDisplayMode).toBe('primary');

    const exported = JSON.parse(
      await exportAllLocalData({ showAdditionalTraditions: true })
    ) as { settings: UserSettings };
    expect(exported.settings.baseInterpretationSystem).toBe('arcana_editorial');
    expect(exported.settings.enabledAdditionalTraditions).toEqual([]);
  });

  it('10. CardInterpretationBlocks is pure display with compact empty notice and zero embedded controls across RU/UK/EN', async () => {
    const CARDS_BY_ID = await loadCardsById();
    const fool = CARDS_BY_ID['major-00-fool'];
    const emptyComparisonConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'comparison',
    };
    const primaryWithAdditionalsConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'primary',
    };
    const standaloneConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'marseille',
    };

    const expectedCompactByLocale = {
      ru: 'Дополнительные трактовки не подключены',
      uk: 'Додаткові тлумачення не підключені',
      en: 'Additional interpretations are not connected',
    } as const;

    for (const loc of ['ru', 'uk', 'en'] as const) {
      expect(UI_COPY[loc].interpretationSystem.additionalEmptyHint).toBe(
        expectedCompactByLocale[loc]
      );

      for (const cfg of [emptyComparisonConfig, primaryWithAdditionalsConfig, standaloneConfig]) {
        await warmCardInterpretationBlocks({
          locale: loc,
          config: cfg,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          showAdditionalTraditions: true,
        });
        const html = renderToStaticMarkup(
          React.createElement(CardInterpretationBlocks, {
            locale: loc,
            config: cfg,
            orientation: 'upright',
            card: fool,
            cardId: fool.id,
            showAdditionalTraditions: true,
          })
        );
        expect(html).not.toContain('<select');
        expect(html).not.toContain('<input');
        expect(html).not.toContain('type="checkbox"');
        expect(html).not.toContain('type="radio"');
        expect(html).not.toContain('Включить сравнение');
        expect(html).not.toContain('Вернуться к основной системе');
      }

      const emptyCompHtml = renderToStaticMarkup(
        React.createElement(CardInterpretationBlocks, {
          locale: loc,
          config: emptyComparisonConfig,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          showAdditionalTraditions: true,
        })
      );
      expect(emptyCompHtml).toContain(expectedCompactByLocale[loc]);
      expect(emptyCompHtml).not.toContain('<button');
      expect(emptyCompHtml).not.toContain(UI_COPY[loc].interpretationSystem.additionalSectionHeading);
    }
  });

  it('11. Encyclopedia catalog exposes only compact Gear settings button while Profile & Encyclopedia settings share the same panel structure cleanly', async () => {
    await Promise.all([loadCardsCatalog(), getAllTraditionCoveragesCache().load()]);
    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const loc of ['ru', 'uk', 'en'] as const) {
      const encCatalogHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(AdditionalTraditionsUiContext.Provider, {
            value: true,
            children: React.createElement(EncyclopediaView, {
              locale: loc,
              onBack: () => {},
            }),
          })
        )
      );
      expect(encCatalogHtml).toContain(`aria-label="${UI_COPY[loc].encyclopedia.settingsButtonLabel}"`);
      expect(encCatalogHtml).not.toContain(UI_COPY[loc].interpretationSystem.baseSystemTitle);
      expect(encCatalogHtml).not.toContain(UI_COPY[loc].interpretationSystem.displayModeTitle);
      expect(encCatalogHtml).not.toContain(UI_COPY[loc].interpretationSystem.additionalTraditionsTitle);

      const profileHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(AdditionalTraditionsUiContext.Provider, {
            value: true,
            children: React.createElement(ProfileView, {
              locale: loc,
              settings: { ...DEFAULT_SETTINGS, locale: loc },
              pendingSyncCount: 0,
              isSoundOn: false,
              onToggleSound: () => {},
              onUpdateSettings: async () => {},
              onRefreshData: async () => {},
              onWipeAllData: async () => {},
            }),
          })
        )
      );
      expect(profileHtml).toContain(UI_COPY[loc].interpretationSystem.appScopeTitle);
      expect(profileHtml).toContain(UI_COPY[loc].interpretationSystem.baseSystemTitle);
      expect(profileHtml).toContain(UI_COPY[loc].interpretationSystem.displayModeTitle);
      expect(profileHtml).toContain(UI_COPY[loc].interpretationSystem.additionalTraditionsTitle);

      const encSettingsPanelHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(InterpretationSettingsPanel, {
            locale: loc,
            config: DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG,
            standaloneSelectId: 'encyclopedia-standalone-select',
            showAdditionalTraditions: true,
            onSelectSystemMode: () => {},
            onSelectDisplayMode: () => {},
            onToggleAdditional: () => {},
            onSelectStandalone: () => {},
          })
        )
      );
      expect(encSettingsPanelHtml).toContain(UI_COPY[loc].interpretationSystem.baseSystemTitle);
      expect(encSettingsPanelHtml).toContain(UI_COPY[loc].interpretationSystem.displayModeTitle);
      expect(encSettingsPanelHtml).toContain(UI_COPY[loc].interpretationSystem.additionalTraditionsTitle);
      expect(encSettingsPanelHtml).toContain('base-interpretation-system-encyclopedia-standalone-select');
    }
    consoleErrorSpy.mockRestore();
  });

  it('12. Preserves strict trilingual UI hygiene (no Russian characters in UK, no Cyrillic prose leakage in EN)', () => {
    const collectStrings = (val: unknown): string[] => {
      if (typeof val === 'string') return [val];
      if (Array.isArray(val)) return val.flatMap(collectStrings);
      if (val && typeof val === 'object') return Object.values(val).flatMap(collectStrings);
      return [];
    };

    const ukStrings = collectStrings(UI_COPY.uk);
    for (const s of ukStrings) {
      expect(s).not.toMatch(/[ыэёъЫЭЁЪ]/);
      expect(s).not.toContain('безвозвратно');
    }

    const enStrings = collectStrings(UI_COPY.en);
    for (const s of enStrings) {
      expect(s).not.toMatch(/[\u0400-\u04FF]/);
    }
  });

  it('13. Full cross-circuit reload & persistence isolation across all 4 fields', async () => {
    // 1. Set Profile app settings
    await saveSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'golden_dawn',
    });

    // 2. Set completely different Encyclopedia review settings
    saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['marseille', 'thoth'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'thoth',
      },
      { showAdditionalTraditions: true }
    );

    // 3. Reload both circuits independently and assert full divergence
    const reloadedGlobal = await loadSettings({ showAdditionalTraditions: true });
    const reloadedEnc = loadEncyclopediaReviewConfig({ showAdditionalTraditions: true });

    expect(extractInterpretationConfig(reloadedGlobal, { showAdditionalTraditions: true })).toEqual({
      interpretationSystemMode: 'arcana',
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'golden_dawn',
    });
    expect(reloadedEnc).toEqual({
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille', 'thoth'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'thoth',
    });

    // 4. Mutate global again and confirm Encyclopedia reload stays intact
    await saveSettings({
      ...reloadedGlobal,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['etteilla'],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: 'etteilla',
    });
    expect(loadEncyclopediaReviewConfig({ showAdditionalTraditions: true })).toEqual({
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille', 'thoth'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'thoth',
    });
  });

  it('14. Opened card detail header exposes compact Settings gear button in RU/UK/EN and preserves backToCardCta', async () => {
    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const reviewConfig = saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['golden_dawn', 'thoth'],
        interpretationDisplayMode: 'comparison',
      },
      { showAdditionalTraditions: true }
    );

    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const detailCard = CARDS_BY_ID['major-02-high-priestess'];
    await warmEncyclopediaCardDetail('major-02-high-priestess', reviewConfig, {
      showAdditionalTraditions: true,
    });

    for (const loc of ['ru', 'uk', 'en'] as const) {
      expect(UI_COPY[loc].encyclopedia.backToCardCta.length).toBeGreaterThan(3);

      await Promise.all([
        warmCardInterpretationBlocks({
          locale: loc,
          config: reviewConfig,
          orientation: 'upright',
          card: detailCard,
          cardId: detailCard.id,
          showAdditionalTraditions: true,
        }),
        warmCardInterpretationBlocks({
          locale: loc,
          config: reviewConfig,
          orientation: 'reversed',
          card: detailCard,
          cardId: detailCard.id,
          showAdditionalTraditions: true,
        }),
      ]);

      const cardDetailHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(AdditionalTraditionsUiContext.Provider, {
            value: true,
            children: React.createElement(EncyclopediaView, {
              locale: loc,
              onBack: () => {},
              initialCardId: 'major-02-high-priestess',
            }),
          })
        )
      );

      expect(cardDetailHtml).toContain(`aria-label="${UI_COPY[loc].encyclopedia.settingsButtonLabel}"`);
      expect(cardDetailHtml).toContain(`title="${UI_COPY[loc].encyclopedia.settingsButtonLabel}"`);
      expect(cardDetailHtml).toContain(UI_COPY[loc].encyclopedia.title);
      expect(cardDetailHtml).toContain(UI_COPY[loc].encyclopedia.contextsTitle);
    }

    consoleErrorSpy.mockRestore();
  });
});

describe('ARCANA Knowledge v4.2 — UI Contextual, Symbolism, Synthesis & Provenance Rendering', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    resetAllKnowledgeCaches();
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: mockStorage,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('1. CardInterpretationBlocks renders active thematic context and typographic provenance attribution without extra controls', async () => {
    const CARDS_BY_ID = await loadCardsById();
    const fool = CARDS_BY_ID['major-00-fool'];
    const rwsConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    };

    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');

    for (const loc of ['ru', 'uk', 'en'] as const) {
      await warmCardInterpretationBlocks({
        locale: loc,
        config: rwsConfig,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
        contextKey: 'career',
      });
      const html = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProvenanceUiContext.Provider, {
            value: true,
            children: React.createElement(CardInterpretationBlocks, {
              locale: loc,
              config: rwsConfig,
              orientation: 'upright',
              card: fool,
              cardId: fool.id,
              contextKey: 'career',
            }),
          })
        )
      );

      expect(html).toContain(UI_COPY[loc].encyclopedia.contextLabels.career);
      expect(html).toContain(UI_COPY[loc].encyclopedia.provenanceOrigins.editorial_interpretation);
      expect(html).toContain(UI_COPY[loc].encyclopedia.editorialStatuses.review);
      expect(html).not.toContain('<select');
      expect(html).not.toContain('<input');
      expect(html).not.toContain('<button');
    }

    await warmCardInterpretationBlocks({
      locale: 'en',
      config: rwsConfig,
      orientation: 'upright',
      card: fool,
      cardId: fool.id,
      contextKey: 'general',
    });
    const generalHtml = renderToStaticMarkup(
      React.createElement(ProvenanceUiContext.Provider, {
        value: true,
        children: React.createElement(CardInterpretationBlocks, {
          locale: 'en',
          config: rwsConfig,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          contextKey: 'general',
        }),
      })
    );
    expect(generalHtml).toContain(UI_COPY.en.encyclopedia.provenanceOrigins.primary_source);
    expect(generalHtml).toContain(UI_COPY.en.encyclopedia.editorialStatuses.approved);
    expect(generalHtml).not.toContain(UI_COPY.en.encyclopedia.contextLabels.career);
  });

  it('2. EncyclopediaView dynamically renders populated v4.2 contexts and guards strict EN/UK hygiene', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reviewConfig = saveEncyclopediaReviewConfig({
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    });
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const magician = CARDS_BY_ID['major-01-magician'];
    await warmEncyclopediaCardDetail('major-01-magician', reviewConfig);

    for (const loc of ['ru', 'uk', 'en'] as const) {
      await Promise.all([
        warmCardInterpretationBlocks({
          locale: loc,
          config: reviewConfig,
          orientation: 'upright',
          card: magician,
          cardId: magician.id,
        }),
        warmCardInterpretationBlocks({
          locale: loc,
          config: reviewConfig,
          orientation: 'reversed',
          card: magician,
          cardId: magician.id,
        }),
      ]);
    }

    const ruHtml = renderToStaticMarkup(
      React.createElement(EncyclopediaView, {
        locale: 'ru',
        onBack: () => {},
        initialCardId: 'major-01-magician',
      })
    );
    expect(ruHtml).toContain(UI_COPY.ru.encyclopedia.contextLabels.self_discovery);
    expect(ruHtml).toContain(UI_COPY.ru.encyclopedia.contextLabels.spirituality);
    expect(ruHtml).toContain(UI_COPY.ru.encyclopedia.contextLabels.creativity);
    expect(ruHtml).toContain(UI_COPY.ru.encyclopedia.contextLabels.choices);
    expect(ruHtml).toContain(UI_COPY.ru.encyclopedia.atomicSymbolismTitle);

    const ukHtml = renderToStaticMarkup(
      React.createElement(EncyclopediaView, {
        locale: 'uk',
        onBack: () => {},
        initialCardId: 'major-01-magician',
      })
    );
    expect(ukHtml).toContain(UI_COPY.uk.encyclopedia.contextLabels.self_discovery);
    expect(ukHtml).toContain(UI_COPY.uk.encyclopedia.contextLabels.creativity);

    const enHtml = renderToStaticMarkup(
      React.createElement(EncyclopediaView, {
        locale: 'en',
        onBack: () => {},
        initialCardId: 'major-01-magician',
      })
    );
    expect(enHtml).toContain(UI_COPY.en.encyclopedia.contextLabels.self_discovery);
    expect(enHtml).not.toMatch(/[\u0400-\u04FF]/);

    consoleErrorSpy.mockRestore();
  });

  it('3. EncyclopediaView scopes symbolism by deck, localizes correspondence kinds, and supports Jungian Minors without clinical or false reversal notices', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const magician = CARDS_BY_ID['major-01-magician'];
    const swords3 = CARDS_BY_ID['swords-03-three'];

    // Marseille Magician -> deck_marseille_conver symbolism count & non-reversed banner
    const marseilleCfg = saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['marseille'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'marseille',
      },
      { showAdditionalTraditions: true }
    );
    const marseilleCount = (
      await getSymbolism('major_01_magician', 'deck_marseille_conver', {
        traditionId: 'marseille',
        includeGeneral: false,
      })
    ).length;
    await Promise.all([
      warmEncyclopediaCardDetail('major-01-magician', marseilleCfg, {
        showAdditionalTraditions: true,
      }),
      warmCardInterpretationBlocks({
        locale: 'ru',
        config: marseilleCfg,
        orientation: 'upright',
        card: magician,
        cardId: magician.id,
        showAdditionalTraditions: true,
      }),
    ]);
    const marseilleHtml = renderToStaticMarkup(
      React.createElement(AdditionalTraditionsUiContext.Provider, {
        value: true,
        children: React.createElement(EncyclopediaView, {
          locale: 'ru',
          onBack: () => {},
          initialCardId: 'major-01-magician',
        }),
      })
    );
    expect(marseilleCount).toBeGreaterThan(0);
    expect(marseilleHtml).toContain(`${UI_COPY.ru.encyclopedia.atomicSymbolismTitle} (${marseilleCount})`);
    expect(marseilleHtml).toContain(UI_COPY.ru.encyclopedia.reversalUnsupportedBanner);
    expect(marseilleHtml).toContain(UI_COPY.ru.encyclopedia.contextLabels.choices);
    expect(marseilleHtml).not.toContain(UI_COPY.ru.encyclopedia.contextLabels.finance);

    // Thoth Magician -> localized correspondence kinds (no raw snake_case keys) + Book of Thoth provenance
    const thothCfg = saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['thoth'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'thoth',
      },
      { showAdditionalTraditions: true }
    );
    await Promise.all([
      warmEncyclopediaCardDetail('major-01-magician', thothCfg, {
        showAdditionalTraditions: true,
      }),
      warmCardInterpretationBlocks({
        locale: 'en',
        config: thothCfg,
        orientation: 'upright',
        card: magician,
        cardId: magician.id,
        showAdditionalTraditions: true,
      }),
    ]);
    const thothHtml = renderToStaticMarkup(
      React.createElement(AdditionalTraditionsUiContext.Provider, {
        value: true,
        children: React.createElement(EncyclopediaView, {
          locale: 'en',
          onBack: () => {},
          initialCardId: 'major-01-magician',
        }),
      })
    );
    expect(thothHtml).toContain(UI_COPY.en.encyclopedia.correspondenceKinds.hebrew_letter);
    expect(thothHtml).not.toContain('hebrew_letter');
    expect(thothHtml).not.toMatch(/[\u0400-\u04FF]/);

    // Jungian Minor (3 of Swords) -> psychology accordion + 4 reflective contexts + reversal supported
    const jungianCfg = saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['jungian_lens'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'jungian_lens',
      },
      { showAdditionalTraditions: true }
    );
    await Promise.all([
      warmEncyclopediaCardDetail('swords-03-three', jungianCfg, {
        showAdditionalTraditions: true,
      }),
      warmCardInterpretationBlocks({
        locale: 'en',
        config: jungianCfg,
        orientation: 'upright',
        card: swords3,
        cardId: swords3.id,
        showAdditionalTraditions: true,
      }),
      warmCardInterpretationBlocks({
        locale: 'en',
        config: jungianCfg,
        orientation: 'reversed',
        card: swords3,
        cardId: swords3.id,
        showAdditionalTraditions: true,
      }),
    ]);
    const jungianMinorHtml = renderToStaticMarkup(
      React.createElement(AdditionalTraditionsUiContext.Provider, {
        value: true,
        children: React.createElement(EncyclopediaView, {
          locale: 'en',
          onBack: () => {},
          initialCardId: 'swords-03-three',
        }),
      })
    );
    expect(jungianMinorHtml).toContain(UI_COPY.en.encyclopedia.psychologyTitle);
    expect(jungianMinorHtml).toContain(UI_COPY.en.encyclopedia.contextLabels.self_discovery);
    expect(jungianMinorHtml).not.toContain(UI_COPY.en.encyclopedia.reversalUnsupportedBanner);
    expect(jungianMinorHtml).not.toMatch(/[\u0400-\u04FF]/);

    consoleErrorSpy.mockRestore();
  });

  it('4. ReadingSynthesisPanel excludes Thoth-only combinations in RWS and renders RWS-compatible interactionType and provenance in RU/EN', async () => {
    const CARDS_BY_ID = await loadCardsById();
    const rwsConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    };
    const thothOnlyPair = [
      {
        positionId: 'pos-1',
        positionKey: 'choices',
        positionName: { ru: 'Выбор', uk: 'Вибір', en: 'Choice' },
        positionDescription: { ru: 'Фокус выбора', uk: 'Фокус вибору', en: 'Choice focus' },
        cardId: 'major-00-fool',
        cardName: CARDS_BY_ID['major-00-fool'].name,
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'pos-2',
        positionKey: 'advice',
        positionName: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        positionDescription: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        cardId: 'major-11-justice',
        cardName: CARDS_BY_ID['major-11-justice'].name,
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    await warmReadingSynthesisPanel({
      cards: thothOnlyPair,
      interpretationConfig: rwsConfig,
      contextKey: 'choices',
    });
    const leakedCheckHtml = renderToStaticMarkup(
      React.createElement(ReadingSynthesisPanel, {
        cards: thothOnlyPair,
        interpretationConfig: rwsConfig,
        contextKey: 'choices',
        locale: 'en',
      })
    );
    expect(leakedCheckHtml).toContain(UI_COPY.en.spreads.noKeyCombinations);
    expect(leakedCheckHtml).not.toContain('Crowley');
    expect(leakedCheckHtml).not.toContain('Adjustment');

    const rwsPair = [
      {
        ...thothOnlyPair[0],
        cardId: 'major-02-high-priestess',
        cardName: CARDS_BY_ID['major-02-high-priestess'].name,
      },
      {
        ...thothOnlyPair[1],
        cardId: 'major-05-hierophant',
        cardName: CARDS_BY_ID['major-05-hierophant'].name,
      },
    ];

    await warmReadingSynthesisPanel({
      cards: rwsPair,
      interpretationConfig: rwsConfig,
      contextKey: 'choices',
    });
    const ruHtml = renderToStaticMarkup(
      React.createElement(ProvenanceUiContext.Provider, {
        value: true,
        children: React.createElement(ReadingSynthesisPanel, {
          cards: rwsPair,
          interpretationConfig: rwsConfig,
          contextKey: 'choices',
          locale: 'ru',
        }),
      })
    );
    expect(ruHtml).toContain(UI_COPY.ru.spreads.interactionTypes.contradiction);
    expect(ruHtml).toContain('ARCANA Curated Pair — Inner Gnosis vs Public Doctrine');
    expect(ruHtml).not.toContain('Crowley');

    const enHtml = renderToStaticMarkup(
      React.createElement(ProvenanceUiContext.Provider, {
        value: true,
        children: React.createElement(ReadingSynthesisPanel, {
          cards: rwsPair,
          interpretationConfig: rwsConfig,
          contextKey: 'choices',
          locale: 'en',
        }),
      })
    );
    expect(enHtml).toContain(UI_COPY.en.spreads.interactionTypes.contradiction);
    expect(enHtml).toContain('ARCANA Curated Pair — Inner Gnosis vs Public Doctrine');
    expect(enHtml).not.toMatch(/[\u0400-\u04FF]/);

    // Defense-in-depth: even if a legacy synthesisSnapshot carries a Thoth combo, ReadingSynthesisPanel filters it out under RWS
    const baseSynth = (await synthesizeReading(thothOnlyPair, { traditionId: 'rws', contextKey: 'choices' }))!;
    const poisonedSynth = {
      ...baseSynth,
      keyCombinations: [
        {
          ruleId: 'combo-v42-01-fool-justice',
          cards: ['major-00-fool', 'major-11-justice'] as [string, string],
          cardNames: [CARDS_BY_ID['major-00-fool'].name, CARDS_BY_ID['major-11-justice'].name] as [
            typeof CARDS_BY_ID['major-00-fool']['name'],
            typeof CARDS_BY_ID['major-11-justice']['name'],
          ],
          positionOrders: [1, 2] as [number, number],
          theme: { ru: 'Шут + Справедливость', uk: 'Блазень + Справедливість', en: 'Fool + Justice' },
          meaning: { ru: 'Adjustment VIII', uk: 'Adjustment VIII', en: 'Adjustment VIII' },
          provenance: {
            sourceRefs: ['src-crowley-thoth-1944'],
            origin: 'editorial_interpretation' as const,
            confidence: 'high' as const,
            editorialStatus: 'approved' as const,
            pageOrSection: 'ARCANA Synthesis + Crowley Book of Thoth (0 + VIII axis)',
          },
        },
      ],
    };
    await warmReadingSynthesisPanel({
      cards: thothOnlyPair,
      synthesis: poisonedSynth,
      interpretationConfig: rwsConfig,
      contextKey: 'choices',
    });
    const filteredHtml = renderToStaticMarkup(
      React.createElement(ReadingSynthesisPanel, {
        cards: thothOnlyPair,
        synthesis: poisonedSynth,
        interpretationConfig: rwsConfig,
        contextKey: 'choices',
        locale: 'en',
      })
    );
    expect(filteredHtml).not.toContain('Crowley Book of Thoth');
    expect(filteredHtml).toContain(UI_COPY.en.spreads.noKeyCombinations);
  });

  it('5. Renders per-context confidence levels and expandable full sourceRefs list across CardInterpretationBlocks, ReadingSynthesisPanel, and EncyclopediaView in RU/UK/EN', async () => {
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const fool = CARDS_BY_ID['major-00-fool'];
    const hierophant = CARDS_BY_ID['major-05-hierophant'];
    const rwsConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    };
    const marseilleConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'marseille',
    };

    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');

    // (A) RWS Fool in 'career' has 2 sourceRefs (Waite 1910 + ARCANA v4) rendered as plain text with zero <a> links and zero license lines
    for (const loc of ['ru', 'uk', 'en'] as const) {
      await warmCardInterpretationBlocks({
        locale: loc,
        config: rwsConfig,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
        contextKey: 'career',
      });
      const html = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProvenanceUiContext.Provider, {
            value: true,
            children: React.createElement(CardInterpretationBlocks, {
              locale: loc,
              config: rwsConfig,
              orientation: 'upright',
              card: fool,
              cardId: fool.id,
              contextKey: 'career',
            }),
          })
        )
      );

      expect(html).toContain(UI_COPY[loc].encyclopedia.confidenceLabel);
      expect(html).toContain(UI_COPY[loc].encyclopedia.confidenceLevels.high);
      expect(html).toContain(`${UI_COPY[loc].encyclopedia.sourcesCountLabel} (2)`);
      expect(html).toContain('<details');
      expect(html).toContain('<summary');
      expect(html).toContain('The Pictorial Key to the Tarot');
      expect(html).toContain('ARCANA Knowledge Package v4.0 Editorial Specification & Solar Model');
      expect(html).not.toContain('<a ');
      expect(html).not.toContain('href=');
      expect(html).not.toContain('Public Domain (historical text)');
      expect(html).not.toContain('CC BY-SA 4.0 (ARCANA editorial texts)');
      if (loc === 'en') {
        expect(html).not.toMatch(/[\u0400-\u04FF]/);
      }
      if (loc === 'uk') {
        expect(html).not.toMatch(/[ыэёъЫЭЁЪ]/);
      }
    }

    // (B) Per-context confidence differs between 'general' (high) and 'spirituality' (medium) in Marseille Fool
    for (const loc of ['ru', 'uk', 'en'] as const) {
      await Promise.all([
        warmCardInterpretationBlocks({
          locale: loc,
          config: marseilleConfig,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          contextKey: 'general',
          showAdditionalTraditions: true,
        }),
        warmCardInterpretationBlocks({
          locale: loc,
          config: marseilleConfig,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          contextKey: 'spirituality',
          showAdditionalTraditions: true,
        }),
      ]);
      const marseilleGeneralHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProvenanceUiContext.Provider, {
            value: true,
            children: React.createElement(CardInterpretationBlocks, {
              locale: loc,
              config: marseilleConfig,
              orientation: 'upright',
              card: fool,
              cardId: fool.id,
              contextKey: 'general',
              showAdditionalTraditions: true,
            }),
          })
        )
      );
      const marseilleSpiritualityHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProvenanceUiContext.Provider, {
            value: true,
            children: React.createElement(CardInterpretationBlocks, {
              locale: loc,
              config: marseilleConfig,
              orientation: 'upright',
              card: fool,
              cardId: fool.id,
              contextKey: 'spirituality',
              showAdditionalTraditions: true,
            }),
          })
        )
      );

      expect(marseilleGeneralHtml).toContain(UI_COPY[loc].encyclopedia.confidenceLevels.high);
      expect(marseilleSpiritualityHtml).toContain(UI_COPY[loc].encyclopedia.confidenceLevels.medium);
      expect(marseilleSpiritualityHtml).toContain(`${UI_COPY[loc].encyclopedia.sourcesCountLabel} (2)`);
      expect(marseilleSpiritualityHtml).not.toContain('<a ');
      expect(marseilleSpiritualityHtml).not.toContain('Public Domain (historical deck iconography)');
      expect(marseilleSpiritualityHtml).not.toContain('CC BY-SA 4.0 (ARCANA editorial texts)');
    }

    // (C) ReadingSynthesisPanel renders localized confidence & plain-text expandable source list for RWS combo (no <a>, no license)
    const rwsComboCards = [
      {
        positionId: 'pos-1',
        positionKey: 'choices',
        positionName: { ru: 'Выбор', uk: 'Вибір', en: 'Choice' },
        positionDescription: { ru: 'Выбор', uk: 'Вибір', en: 'Choice' },
        cardId: 'major-02-high-priestess',
        cardName: CARDS_BY_ID['major-02-high-priestess'].name,
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'pos-2',
        positionKey: 'advice',
        positionName: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        positionDescription: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        cardId: 'major-05-hierophant',
        cardName: CARDS_BY_ID['major-05-hierophant'].name,
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    await warmReadingSynthesisPanel({
      cards: rwsComboCards,
      interpretationConfig: rwsConfig,
      contextKey: 'choices',
    });

    for (const loc of ['ru', 'uk', 'en'] as const) {
      const synthHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProvenanceUiContext.Provider, {
            value: true,
            children: React.createElement(ReadingSynthesisPanel, {
              cards: rwsComboCards,
              interpretationConfig: rwsConfig,
              contextKey: 'choices',
              locale: loc,
            }),
          })
        )
      );
      expect(synthHtml).toContain(UI_COPY[loc].encyclopedia.confidenceLabel);
      expect(synthHtml).toContain(UI_COPY[loc].encyclopedia.confidenceLevels.high);
      expect(synthHtml).toContain(`${UI_COPY[loc].encyclopedia.sourcesCountLabel} (`);
      expect(synthHtml).toContain('The Pictorial Key to the Tarot');
      expect(synthHtml).not.toContain('<a ');
      expect(synthHtml).not.toContain('Public Domain (historical text)');
      if (loc === 'en') {
        expect(synthHtml).not.toMatch(/[\u0400-\u04FF]/);
      }
      if (loc === 'uk') {
        expect(synthHtml).not.toMatch(/[ыэёъЫЭЁЪ]/);
      }
    }

    // (D) EncyclopediaView French Occult Hierophant displays medium confidence & dual Levi/Papus expandable source list
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const frenchCfg = saveEncyclopediaReviewConfig(
      {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: ['french_occult'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'french_occult',
      },
      { showAdditionalTraditions: true }
    );
    await warmEncyclopediaCardDetail('major-05-hierophant', frenchCfg, {
      showAdditionalTraditions: true,
    });
    for (const loc of ['ru', 'uk', 'en'] as const) {
      await warmCardInterpretationBlocks({
        locale: loc,
        config: frenchCfg,
        orientation: 'upright',
        card: hierophant,
        cardId: hierophant.id,
        showAdditionalTraditions: true,
      });
      const encHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(AdditionalTraditionsUiContext.Provider, {
            value: true,
            children: React.createElement(ProvenanceUiContext.Provider, {
              value: true,
              children: React.createElement(EncyclopediaView, {
                locale: loc,
                onBack: () => {},
                initialCardId: 'major-05-hierophant',
              }),
            }),
          })
        )
      );
      expect(encHtml).toContain(UI_COPY[loc].encyclopedia.confidenceLevels.medium);
      expect(encHtml).toContain(`${UI_COPY[loc].encyclopedia.sourcesCountLabel} (2)`);
      // Verify expanded ProvenanceFooter <details> lists in EncyclopediaView contain no <a> links or src.license text
      const footerDetails = encHtml.match(/<details class="group mt-1">[\s\S]*?<\/details>/g) ?? [];
      expect(footerDetails.length).toBeGreaterThan(0);
      for (const block of footerDetails) {
        expect(block).not.toContain('<a ');
        expect(block).not.toContain('Public Domain (historical treatises)');
        expect(block).not.toContain('Public Domain (historical translation)');
      }
      if (loc === 'en') {
        expect(encHtml).not.toMatch(/[\u0400-\u04FF]/);
      }
      if (loc === 'uk') {
        expect(encHtml).not.toMatch(/[ыэёъЫЭЁЪ]/);
      }
    }
    consoleErrorSpy.mockRestore();
  });

  it('6. Guarantees src/views and src/components do not render license fields or <a href={...url}> source links (SSR + source guard)', async () => {
    const viewAndComponentSources = import.meta.glob(
      ['../views/*.tsx', '../components/*.tsx'],
      { eager: true, query: '?raw', import: 'default' }
    ) as Record<string, string>;

    const scannedPaths = Object.keys(viewAndComponentSources);
    expect(scannedPaths.length).toBeGreaterThanOrEqual(10);

    for (const [filePath, source] of Object.entries(viewAndComponentSources)) {
      expect(source, `${filePath} must not render .license`).not.toMatch(/\.\s*license\b/);
      expect(
        source,
        `${filePath} must not render <a href={...url}> source links`
      ).not.toMatch(/<a\b[^>]*href=\{[^}]*\.url\b/);
    }

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const CARDS_BY_ID = await loadCardsById();
    const fool = CARDS_BY_ID['major-00-fool'];
    const arcanaCfg = saveEncyclopediaReviewConfig({
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    });
    await warmEncyclopediaCardDetail('major-00-fool', arcanaCfg);

    for (const loc of ['ru', 'uk', 'en'] as const) {
      await warmCardInterpretationBlocks({
        locale: loc,
        config: arcanaCfg,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
      });
      const encHtml = renderToStaticMarkup(
        React.createElement(ProvenanceUiContext.Provider, {
          value: true,
          children: React.createElement(EncyclopediaView, {
            locale: loc,
            onBack: () => {},
            initialCardId: 'major-00-fool',
          }),
        })
      );
      expect(encHtml).toContain('ARCANA');
      expect(encHtml).not.toContain('Public Domain');
      expect(encHtml).not.toContain('CC BY-SA 4.0');
      expect(encHtml).not.toContain('<a ');
      expect(encHtml).not.toMatch(/<a\b[^>]*href=/i);
    }
    consoleErrorSpy.mockRestore();
  });

  it('7. When SHOW_PROVENANCE_UI is false (default), SSR output hides provenance, editorial status, confidence, claims, sourceAttribution, and Sources (N) across screens', async () => {
    expect(SHOW_PROVENANCE_UI).toBe(false);

    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const fool = CARDS_BY_ID['major-00-fool'];
    const rwsConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    };
    const arcanaCfg = saveEncyclopediaReviewConfig({
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    });

    const synthCards = [
      {
        positionId: 'pos-1',
        positionKey: 'choices',
        positionName: { ru: 'Выбор', uk: 'Вибір', en: 'Choice' },
        positionDescription: { ru: 'Выбор', uk: 'Вибір', en: 'Choice' },
        cardId: 'major-02-high-priestess',
        cardName: CARDS_BY_ID['major-02-high-priestess'].name,
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'pos-2',
        positionKey: 'advice',
        positionName: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        positionDescription: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        cardId: 'major-05-hierophant',
        cardName: CARDS_BY_ID['major-05-hierophant'].name,
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    const snap = await buildCardInterpretationSnapshots(fool, 'upright', rwsConfig, 'general');
    const dailyReading: ReadingRecord = {
      id: 'daily-provenance-hidden-check',
      kind: 'daily',
      spreadId: 'daily-card',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
      dailyCategory: 'general',
      localDate: '2026-12-14',
      traditionId: rwsConfig.baseInterpretationSystem,
      interpretationConfig: rwsConfig,
      cards: [
        {
          positionId: 'daily-1',
          positionKey: 'general',
          positionName: { ru: 'Общий фон дня', uk: 'Загальний фон дня', en: 'General Focus' },
          positionDescription: { ru: 'Фокус дня', uk: 'Фокус дня', en: 'Focus' },
          cardId: fool.id,
          cardName: fool.name,
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: snap.interpretationSnapshot,
          interpretationSnapshots: snap.interpretationSnapshots,
          interpretationStatuses: snap.interpretationStatuses,
        },
      ],
      note: '',
      tags: ['daily'],
      isFavorite: false,
      createdAt: '2026-12-14T08:00:00.000Z',
      updatedAt: '2026-12-14T08:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };

    await warmEncyclopediaCardDetail('major-00-fool', arcanaCfg);
    await warmReadingSynthesisPanel({
      cards: synthCards,
      interpretationConfig: rwsConfig,
      contextKey: 'choices',
    });

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const loc of ['ru', 'uk', 'en'] as const) {
      await Promise.all([
        warmCardInterpretationBlocks({
          locale: loc,
          config: rwsConfig,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          contextKey: 'general',
        }),
        warmCardInterpretationBlocks({
          locale: loc,
          config: arcanaCfg,
          orientation: 'upright',
          card: fool,
          cardId: fool.id,
          contextKey: 'general',
        }),
      ]);

      const outputs = [
        renderToStaticMarkup(
          React.createElement(CardInterpretationBlocks, {
            locale: loc,
            config: rwsConfig,
            orientation: 'upright',
            card: fool,
            cardId: fool.id,
            contextKey: 'general',
          })
        ),
        renderToStaticMarkup(
          React.createElement(ReadingSynthesisPanel, {
            cards: synthCards,
            interpretationConfig: rwsConfig,
            contextKey: 'choices',
            locale: loc,
          })
        ),
        renderToStaticMarkup(
          React.createElement(EncyclopediaView, {
            locale: loc,
            onBack: () => {},
            initialCardId: 'major-00-fool',
          })
        ),
        renderToStaticMarkup(
          React.createElement(DailyView, {
            locale: loc,
            allowReversed: true,
            interpretationConfig: rwsConfig,
            localDate: '2026-12-14',
            todayReadings: [dailyReading],
            syncEnabled: false,
            onSaveReading: async () => {},
            onBack: () => {},
          })
        ),
      ];

      const encCopy = UI_COPY[loc].encyclopedia;
      const forbiddenStrings = [
        encCopy.confidenceLabel,
        encCopy.originLabel,
        encCopy.sourceTitle,
        encCopy.sourcesAndClaimsBtn,
        `${encCopy.sourcesCountLabel} (`,
        encCopy.editorialStatuses.approved,
        encCopy.editorialStatuses.review,
        encCopy.provenanceOrigins.primary_source,
        encCopy.provenanceOrigins.editorial_interpretation,
        'Библиотека ARCANA',
        'Бібліотека ARCANA',
        'ARCANA Library v4',
        '<details',
      ];

      for (const html of outputs) {
        for (const forbidden of forbiddenStrings) {
          expect(html).not.toContain(forbidden);
        }
      }
    }
    expect(spreadsViewSource).toMatch(/\{showProvenance\s*&&\s*\([\s\S]{0,120}activeSpread\.sourceAttribution/);
    consoleErrorSpy.mockRestore();
  });

  it('8. BATCH 10.3 — ReadingSynthesisPanel exposes additional-tradition combinations only in comparison/additional_only modes with explicit labels across RU/UK/EN', async () => {
    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const pairByTradition: Array<{
      traditionId: AdditionalTraditionId;
      cards: [string, string];
      contextKey: 'choices' | 'career' | 'spirituality' | 'self_discovery' | 'general';
    }> = [
      { traditionId: 'thoth', cards: ['major-00-fool', 'major-11-justice'], contextKey: 'choices' },
      {
        traditionId: 'golden_dawn',
        cards: ['major-01-magician', 'wands-01-ace'],
        contextKey: 'career',
      },
      {
        traditionId: 'french_occult',
        cards: ['major-01-magician', 'major-02-high-priestess'],
        contextKey: 'spirituality',
      },
      {
        traditionId: 'jungian_lens',
        cards: ['major-05-hierophant', 'major-15-devil'],
        contextKey: 'self_discovery',
      },
      {
        traditionId: 'marseille',
        cards: ['major-10-wheel-of-fortune', 'major-11-justice'],
        contextKey: 'general',
      },
      {
        traditionId: 'etteilla',
        cards: ['major-12-hanged-man', 'major-19-sun'],
        contextKey: 'general',
      },
    ];

    const makeCards = (pair: [string, string]) => [
      {
        positionId: 'p1',
        positionKey: 'situation',
        positionName: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
        positionDescription: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
        cardId: pair[0],
        cardName: CARDS_BY_ID[pair[0]].name,
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'p2',
        positionKey: 'advice',
        positionName: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
        positionDescription: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
        cardId: pair[1],
        cardName: CARDS_BY_ID[pair[1]].name,
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    // (A) primary mode ignores enabledAdditionalTraditions; comparison shows enabled additionals & hides disabled ones
    const thothPairCards = makeCards(['major-00-fool', 'major-11-justice']);
    const primaryCfg: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth', 'etteilla'],
      interpretationDisplayMode: 'primary',
    };
    const comparisonCfg: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth'],
      interpretationDisplayMode: 'comparison',
    };
    const frenchVsDisabledEtteillaCards = makeCards(['major-12-hanged-man', 'major-19-sun']);

    await Promise.all([
      warmReadingSynthesisPanel({
        cards: thothPairCards,
        interpretationConfig: primaryCfg,
        contextKey: 'choices',
        showAdditionalTraditions: true,
      }),
      warmReadingSynthesisPanel({
        cards: thothPairCards,
        interpretationConfig: comparisonCfg,
        contextKey: 'choices',
        showAdditionalTraditions: true,
      }),
      warmReadingSynthesisPanel({
        cards: frenchVsDisabledEtteillaCards,
        interpretationConfig: comparisonCfg,
        contextKey: 'general',
        showAdditionalTraditions: true,
      }),
    ]);

    for (const loc of ['ru', 'uk', 'en'] as const) {
      const primaryHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ReadingSynthesisPanel, {
            cards: thothPairCards,
            interpretationConfig: primaryCfg,
            contextKey: 'choices',
            locale: loc,
            showAdditionalTraditions: true,
          })
        )
      );
      expect(primaryHtml).not.toContain('additional-combinations-section');
      expect(primaryHtml).not.toContain('combination-tradition-label');
      expect(primaryHtml).toContain(UI_COPY[loc].spreads.noKeyCombinations);

      const comparisonHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ReadingSynthesisPanel, {
            cards: thothPairCards,
            interpretationConfig: comparisonCfg,
            contextKey: 'choices',
            locale: loc,
            showAdditionalTraditions: true,
          })
        )
      );
      expect(comparisonHtml).toContain('additional-combinations-section');
      expect(comparisonHtml).toContain('combination-tradition-label');
      expect(comparisonHtml).toContain(UI_COPY[loc].spreads.additionalCombinationsTitle);
      expect(comparisonHtml).toContain(UI_COPY[loc].spreads.noBaseKeyCombinations);
      expect(comparisonHtml).toContain(
        `${UI_COPY[loc].spreads.traditionBadgePrefix}: ${
          loc === 'en' ? 'Thoth' : 'Таро Тота (Thoth)'
        }`
      );
      // Primary summary stays free of additional combination prose
      expect(comparisonHtml).not.toContain('Особое сочетание расклада');
      expect(comparisonHtml).not.toContain('Key combination:');

      const disabledHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ReadingSynthesisPanel, {
            cards: frenchVsDisabledEtteillaCards,
            interpretationConfig: comparisonCfg,
            contextKey: 'general',
            locale: loc,
            showAdditionalTraditions: true,
          })
        )
      );
      expect(disabledHtml).not.toContain('additional-combinations-section');
      expect(disabledHtml).not.toContain('Etteilla');

      if (loc === 'en') {
        expect(comparisonHtml).not.toMatch(/[\u0400-\u04FF]/);
      }
      if (loc === 'uk') {
        expect(comparisonHtml).not.toMatch(/[ыэёъЫЭЁЪ]/);
      }
    }

    // (B) additional_only mode works for all 6 additional traditions across RU/UK/EN
    for (const item of pairByTradition) {
      const cards = makeCards(item.cards);
      const standaloneCfg: InterpretationConfigSnapshot = {
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: [item.traditionId],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: item.traditionId,
      };
      await warmReadingSynthesisPanel({
        cards,
        interpretationConfig: standaloneCfg,
        contextKey: item.contextKey,
        showAdditionalTraditions: true,
      });

      for (const loc of ['ru', 'uk', 'en'] as const) {
        const html = decodeEntities(
          renderToStaticMarkup(
            React.createElement(ReadingSynthesisPanel, {
              cards,
              interpretationConfig: standaloneCfg,
              contextKey: item.contextKey,
              locale: loc,
              showAdditionalTraditions: true,
            })
          )
        );
        expect(html).toContain('active-tradition-synthesis-label');
        expect(html).toContain('combination-tradition-label');
        expect(html).toContain(UI_COPY[loc].spreads.activeTraditionSynthesisLabel);
        expect(html).not.toContain(UI_COPY[loc].interpretationSystem.synthesisUnsupportedTitle);
        if (loc === 'en') {
          expect(html).not.toMatch(/[\u0400-\u04FF]/);
        }
        if (loc === 'uk') {
          expect(html).not.toMatch(/[ыэёъЫЭЁЪ]/);
        }
      }
    }
  });
});

describe('ARCANA BATCH 11.2 — Additional Traditions Preparation Pool Gating (SHOW_ADDITIONAL_TRADITIONS = false)', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    resetAllKnowledgeCaches();
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('1. Keeps SHOW_ADDITIONAL_TRADITIONS = false and PUBLIC_TRADITION_IDS strictly restricted to ["arcana_editorial", "rws"]', () => {
    expect(SHOW_ADDITIONAL_TRADITIONS).toBe(false);
    expect(PUBLIC_TRADITION_IDS).toEqual(['arcana_editorial', 'rws']);
  });

  it('2. Settings UI (InterpretationSettingsPanel, ProfileView, EncyclopediaView) shows only ARCANA and Classic RWS across RU/UK/EN and hides display mode + all 6 pool traditions', async () => {
    await Promise.all([loadCardsCatalog(), getAllTraditionCoveragesCache().load()]);
    const decodeEntities = (s: string) => s.replace(/&amp;/g, '&');
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const rawHiddenConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth', 'golden_dawn', 'marseille'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'thoth',
    };

    const hiddenTraditionMarkers = [
      'Golden Dawn',
      'Золотая Заря',
      'Золота Зоря',
      'Thoth',
      'Таро Тота',
      'Marseille',
      'Марсель',
      'Etteilla',
      'Эттейла',
      'Еттейла',
      'French Occult',
      'Французский',
      'Французький',
      'Jungian',
      'Юнгиан',
      'Юнгіан',
    ];

    for (const loc of ['ru', 'uk', 'en'] as const) {
      const panelHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(InterpretationSettingsPanel, {
            locale: loc,
            config: rawHiddenConfig,
            standaloneSelectId: 'profile-standalone-select',
            onSelectSystemMode: () => {},
            onSelectDisplayMode: () => {},
            onToggleAdditional: () => {},
            onSelectStandalone: () => {},
          })
        )
      );
      expect(panelHtml).toContain('ARCANA');
      expect(panelHtml).toContain('RWS');
      expect(panelHtml).toContain(UI_COPY[loc].interpretationSystem.baseSystemTitle);
      expect(panelHtml).not.toContain(UI_COPY[loc].interpretationSystem.displayModeTitle);
      expect(panelHtml).not.toContain(UI_COPY[loc].interpretationSystem.additionalTraditionsTitle);
      expect(panelHtml).not.toContain('<select');
      for (const marker of hiddenTraditionMarkers) {
        expect(panelHtml).not.toContain(marker);
      }

      const profileHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(ProfileView, {
            locale: loc,
            settings: {
              ...DEFAULT_SETTINGS,
              locale: loc,
              ...rawHiddenConfig,
            },
            pendingSyncCount: 0,
            isSoundOn: false,
            onToggleSound: () => {},
            onUpdateSettings: async () => {},
            onRefreshData: async () => {},
            onWipeAllData: async () => {},
          })
        )
      );
      expect(profileHtml).toContain('ARCANA');
      expect(profileHtml).toContain('RWS');
      expect(profileHtml).not.toContain(UI_COPY[loc].interpretationSystem.displayModeTitle);
      expect(profileHtml).not.toContain(UI_COPY[loc].interpretationSystem.additionalTraditionsTitle);
      expect(profileHtml).not.toContain('<select');
      for (const marker of hiddenTraditionMarkers) {
        expect(profileHtml).not.toContain(marker);
      }

      const encSettingsHtml = decodeEntities(
        renderToStaticMarkup(
          React.createElement(EncyclopediaView, {
            locale: loc,
            onBack: () => {},
            initialCardId: 'major-00-fool',
          })
        )
      );
      expect(encSettingsHtml).toContain('ARCANA');
      for (const marker of hiddenTraditionMarkers) {
        expect(encSettingsHtml).not.toContain(marker);
      }
    }

    consoleErrorSpy.mockRestore();
  });

  it('3. sanitizeInterpretationConfig forces primary mode, clears enabledAdditionalTraditions & standaloneTraditionId, and restricts baseInterpretationSystem to PUBLIC_TRADITION_IDS', () => {
    expect(
      sanitizeInterpretationConfig({
        baseInterpretationSystem: 'rws',
        enabledAdditionalTraditions: ['thoth'],
        interpretationDisplayMode: 'comparison',
        standaloneTraditionId: 'thoth',
      })
    ).toEqual({
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    });

    expect(
      sanitizeInterpretationConfig({
        baseInterpretationSystem: 'thoth' as unknown as 'rws',
        enabledAdditionalTraditions: ['etteilla'],
        interpretationDisplayMode: 'additional_only',
        standaloneTraditionId: 'etteilla',
      })
    ).toEqual({
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    });
  });

  it('4. Preserves saved raw additional-tradition preferences in IndexedDB/localStorage without deleting or overwriting them on read/use', async () => {
    const richSettings: UserSettings = {
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'thoth',
    };
    await saveSettings(richSettings);

    const encConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille'],
      interpretationDisplayMode: 'additional_only',
      standaloneTraditionId: 'marseille',
    };
    saveEncyclopediaReviewConfig(encConfig, { showAdditionalTraditions: true });

    // Reads with default flag (false) expose sanitized primary-only settings
    const loadedPublic = await loadSettings();
    expect(extractInterpretationConfig(loadedPublic)).toEqual({
      interpretationSystemMode: 'rws',
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    });

    const exportedPublic = JSON.parse(await exportAllLocalData()) as { settings: UserSettings };
    expect(extractInterpretationConfig(exportedPublic.settings)).toEqual({
      interpretationSystemMode: 'rws',
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    });

    expect(loadEncyclopediaReviewConfig()).toEqual({
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    });

    // Unrelated import without active additional preferences preserves existing raw hidden settings
    const importedResult = await importLocalData(
      JSON.stringify({
        app: 'ARCANA',
        schemaVersion: 2,
        settings: { locale: 'en' },
        readings: [],
      })
    );
    expect(importedResult.settings?.enabledAdditionalTraditions).toEqual([]);
    expect(importedResult.settings?.interpretationDisplayMode).toBe('primary');

    // Underlying raw stored data in IndexedDB & localStorage remains intact when flag is re-enabled
    const rawRestored = await loadSettings({ showAdditionalTraditions: true });
    expect(rawRestored.baseInterpretationSystem).toBe('rws');
    expect(rawRestored.enabledAdditionalTraditions).toEqual(['thoth', 'jungian_lens']);
    expect(rawRestored.interpretationDisplayMode).toBe('comparison');
    expect(rawRestored.standaloneTraditionId).toBe('thoth');

    const rawEncRestored = loadEncyclopediaReviewConfig({ showAdditionalTraditions: true });
    expect(rawEncRestored).toEqual(encConfig);
  });

  it('5. Live ReadingSynthesisPanel and DailyView emit zero additional-tradition blocks or combinations even when passed a raw multi-tradition config', async () => {
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const fool = CARDS_BY_ID['major-00-fool'];
    const rawMultiConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'thoth',
    };
    const thothPairCards = [
      {
        positionId: 'p1',
        positionKey: 'situation',
        positionName: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
        positionDescription: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
        cardId: 'major-00-fool',
        cardName: CARDS_BY_ID['major-00-fool'].name,
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'p2',
        positionKey: 'advice',
        positionName: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
        positionDescription: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
        cardId: 'major-11-justice',
        cardName: CARDS_BY_ID['major-11-justice'].name,
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    await Promise.all([
      warmReadingSynthesisPanel({
        cards: thothPairCards,
        interpretationConfig: rawMultiConfig,
        contextKey: 'choices',
      }),
      warmCardInterpretationBlocks({
        locale: 'ru',
        config: rawMultiConfig,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
        contextKey: 'general',
      }),
    ]);

    const synthHtml = renderToStaticMarkup(
      React.createElement(ReadingSynthesisPanel, {
        cards: thothPairCards,
        interpretationConfig: rawMultiConfig,
        contextKey: 'choices',
        locale: 'en',
      })
    );
    expect(synthHtml).not.toContain('additional-combinations-section');
    expect(synthHtml).not.toContain('combination-tradition-label');
    expect(synthHtml).toContain(UI_COPY.en.spreads.noKeyCombinations);
    expect(synthHtml).not.toContain('Thoth');

    const cardBlocksHtml = renderToStaticMarkup(
      React.createElement(CardInterpretationBlocks, {
        locale: 'en',
        config: rawMultiConfig,
        orientation: 'upright',
        card: fool,
        cardId: fool.id,
        contextKey: 'general',
      })
    );
    expect(cardBlocksHtml).not.toContain('Thoth');
    expect(cardBlocksHtml).not.toContain(UI_COPY.en.interpretationSystem.additionalSectionHeading);

    const dailySnap = await buildCardInterpretationSnapshots(fool, 'upright', rawMultiConfig, 'general');
    const dailyReading: ReadingRecord = {
      id: 'daily-flag-off-check',
      kind: 'daily',
      spreadId: 'daily-card',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
      dailyCategory: 'general',
      localDate: '2026-12-15',
      traditionId: 'rws',
      interpretationConfig: rawMultiConfig,
      cards: [
        {
          positionId: 'daily-1',
          positionKey: 'general',
          positionName: { ru: 'Общий фон дня', uk: 'Загальний фон дня', en: 'Focus' },
          positionDescription: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          cardId: fool.id,
          cardName: fool.name,
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: dailySnap.interpretationSnapshot,
          interpretationSnapshots: dailySnap.interpretationSnapshots,
          interpretationStatuses: dailySnap.interpretationStatuses,
        },
      ],
      note: '',
      tags: ['daily'],
      isFavorite: false,
      createdAt: '2026-12-15T08:00:00.000Z',
      updatedAt: '2026-12-15T08:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const dailyHtml = renderToStaticMarkup(
      React.createElement(DailyView, {
        locale: 'en',
        allowReversed: true,
        interpretationConfig: rawMultiConfig,
        localDate: '2026-12-15',
        todayReadings: [dailyReading],
        syncEnabled: false,
        onSaveReading: async () => {},
        onBack: () => {},
      })
    );
    consoleErrorSpy.mockRestore();
    expect(dailyHtml).not.toContain('Thoth');
    expect(dailyHtml).not.toContain(UI_COPY.en.interpretationSystem.additionalSectionHeading);
  });

  it('6. HistoryView still renders previously saved additional-tradition snapshots and synthesis intact when SHOW_ADDITIONAL_TRADITIONS is false', async () => {
    const { cardsById: CARDS_BY_ID } = await loadCardsCatalog();
    const fool = CARDS_BY_ID['major-00-fool'];
    const justice = CARDS_BY_ID['major-11-justice'];
    const historicalConfig: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['thoth'],
      interpretationDisplayMode: 'comparison',
      standaloneTraditionId: 'thoth',
    };
    const [foolSnap, justiceSnap] = await Promise.all([
      buildCardInterpretationSnapshots(fool, 'upright', historicalConfig, 'choices'),
      buildCardInterpretationSnapshots(justice, 'upright', historicalConfig, 'choices'),
    ]);
    const savedSynthesis = await synthesizeReading(
      [
        { cardId: fool.id, orientation: 'upright', revealOrder: 1 },
        { cardId: justice.id, orientation: 'upright', revealOrder: 2 },
      ],
      {
        traditionId: 'rws',
        additionalTraditions: ['thoth'],
        contextKey: 'choices',
      }
    );

    const savedReading: ReadingRecord = {
      id: 'history-preserved-thoth-snapshot',
      kind: 'spread',
      spreadId: 'two-choices',
      spreadVersion: '1.0.0',
      spreadName: { ru: 'Исторический расклад', uk: 'Історичний розклад', en: 'Saved Reading' },
      traditionId: 'rws',
      interpretationConfig: historicalConfig,
      cards: [
        {
          positionId: 'p1',
          positionKey: 'choices',
          positionName: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
          positionDescription: { ru: 'Позиция 1', uk: 'Позиція 1', en: 'Position 1' },
          cardId: fool.id,
          cardName: fool.name,
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: foolSnap.interpretationSnapshot,
          interpretationSnapshots: foolSnap.interpretationSnapshots,
          interpretationStatuses: foolSnap.interpretationStatuses,
        },
        {
          positionId: 'p2',
          positionKey: 'advice',
          positionName: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
          positionDescription: { ru: 'Позиция 2', uk: 'Позиція 2', en: 'Position 2' },
          cardId: justice.id,
          cardName: justice.name,
          orientation: 'upright',
          revealOrder: 2,
          interpretationSnapshot: justiceSnap.interpretationSnapshot,
          interpretationSnapshots: justiceSnap.interpretationSnapshots,
          interpretationStatuses: justiceSnap.interpretationStatuses,
        },
      ],
      synthesisSnapshot: savedSynthesis,
      note: 'Старый сохранённый расклад с Thoth',
      tags: ['choices'],
      isFavorite: false,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
      revision: 1,
      syncStatus: 'local-only',
    };

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const historyHtml = renderToStaticMarkup(
      React.createElement(HistoryView, {
        locale: 'en',
        readings: [savedReading],
        selectedReading: savedReading,
        onSelectReading: () => {},
        onUpdateReading: async () => {},
        onDeleteReading: async () => {},
      })
    );
    consoleErrorSpy.mockRestore();

    expect(historyHtml).toContain('Saved Reading');
    expect(historyHtml).toContain('Thoth');
    expect(historyHtml).toContain(UI_COPY.en.interpretationSystem.additionalSectionHeading);
    expect(historyHtml).toContain('additional-combinations-section');
    expect(historyHtml).toContain(UI_COPY.en.spreads.additionalCombinationsTitle);
  });
});

describe('ARCANA + Rider–Waite comparative synthesis', () => {
  it('renders two independent system syntheses followed by a separate similarities/differences analysis', async () => {
    const cards: DrawnCardRecord[] = [
      {
        positionId: 'past',
        positionKey: 'past',
        positionName: { ru: 'Прошлое', uk: 'Минуле', en: 'Past' },
        positionDescription: { ru: 'Прошлое', uk: 'Минуле', en: 'Past' },
        cardId: 'major-00-fool',
        cardName: { ru: 'Шут', uk: 'Блазень', en: 'The Fool' },
        orientation: 'upright',
        revealOrder: 1,
        interpretationSnapshot: { ru: 'Старый снимок', uk: 'Старий знімок', en: 'Saved snapshot' },
      },
      {
        positionId: 'future',
        positionKey: 'future',
        positionName: { ru: 'Будущее', uk: 'Майбутнє', en: 'Future' },
        positionDescription: { ru: 'Будущее', uk: 'Майбутнє', en: 'Future' },
        cardId: 'major-11-justice',
        cardName: { ru: 'Правосудие', uk: 'Правосуддя', en: 'Justice' },
        orientation: 'upright',
        revealOrder: 2,
        interpretationSnapshot: { ru: 'Старый снимок', uk: 'Старий знімок', en: 'Saved snapshot' },
      },
    ];
    const synthesisCards = cards.map(({ cardId, orientation, revealOrder }) => ({
      cardId,
      orientation,
      revealOrder,
    }));
    const [arcana, rws] = await Promise.all([
      synthesizeReading(synthesisCards, { traditionId: 'arcana_editorial', contextKey: 'general' }),
      synthesizeReading(synthesisCards, { traditionId: 'rws', contextKey: 'general' }),
    ]);
    expect(arcana).toBeDefined();
    expect(rws).toBeDefined();

    const html = renderToStaticMarkup(
      React.createElement(ReadingComparisonSynthesisPanel, {
        cards,
        synthesisSnapshots: { arcana_editorial: arcana!, rws: rws! },
        interpretationConfig: {
          interpretationSystemMode: 'comparison',
          baseInterpretationSystem: 'arcana_editorial',
          enabledAdditionalTraditions: [],
          interpretationDisplayMode: 'primary',
        },
        contextKey: 'general',
        locale: 'ru',
        isHistoricalSnapshot: true,
      })
    );

    expect(html).toContain('data-comparison-analysis="true"');
    expect(html).toContain('ARCANA');
    expect(html).toContain('Райдер—Уэйт');
    expect(html).toContain('Сходства и различия');
  });
});
