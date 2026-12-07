import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCorrespondences,
  getInterpretation,
  getInterpretationBundle,
  getPsychologyProfile,
  getSymbolism,
  getTradition,
  getTraditionCoverage,
  resolveText,
} from '../adapters/knowledgeAdapter';
import { CARDS_BY_ID } from '../data/cards';
import { migrateLegacyReadings } from '../data/knowledge/cardsV4';
import { UI_COPY } from '../i18n/translations';
import {
  DEFAULT_SETTINGS,
  exportAllLocalData,
  importLocalData,
  loadReadings,
  loadSettings,
  normalizeInterpretationSettings,
  saveSettings,
  upsertReading,
} from '../infrastructure/storage';
import { buildCardInterpretationSnapshots, getCardInterpretationEntry } from './deck';
import { isSynthesisSupportedForTradition, synthesizeReading } from './synthesis';
import type { InterpretationConfigSnapshot, ReadingRecord, UserSettings } from './types';
import type { AdditionalTraditionId, TraditionId } from './types/knowledge';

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
    expect(DEFAULT_SETTINGS.enabledAdditionalTraditions).toEqual([]);
    expect(DEFAULT_SETTINGS.interpretationDisplayMode).toBe('primary');
    expect(DEFAULT_SETTINGS.standaloneTraditionId).toBeUndefined();

    expect(normalized.baseInterpretationSystem).toBe('arcana_editorial');
    expect(normalized.enabledAdditionalTraditions).toEqual([]);
    expect(normalized.interpretationDisplayMode).toBe('primary');
    expect(normalized.standaloneTraditionId).toBeUndefined();
  });

  it('2. Switching base system to RWS does not alter additionals and never falls back to ARCANA for missing cards', () => {
    const switched = normalizeInterpretationSettings({
      ...DEFAULT_SETTINGS,
      baseInterpretationSystem: 'rws',
    });
    expect(switched.baseInterpretationSystem).toBe('rws');
    expect(switched.enabledAdditionalTraditions).toEqual([]);

    const missingRws = getInterpretation({
      cardId: 'major_02_high_priestess',
      traditionId: 'rws',
      orientation: 'upright',
    });
    expect(missingRws.status).toBe('missing');
    expect(missingRws.interpretation).toBeUndefined();
    expect(missingRws.hasContent).toBe(false);

    const highPriestess = CARDS_BY_ID['major-02-high-priestess'];
    const arcanaEntry = getCardInterpretationEntry(
      highPriestess,
      'upright',
      undefined,
      undefined,
      'arcana_editorial'
    );
    const rwsEntry = getCardInterpretationEntry(
      highPriestess,
      'upright',
      undefined,
      undefined,
      'rws'
    );
    expect(rwsEntry.status).toBe('missing');
    expect(rwsEntry.text.ru).not.toContain(highPriestess.uprightDetails.general.ru);
    expect(rwsEntry.text.ru).not.toBe(arcanaEntry.text.ru);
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

  it('4. Enabling multiple additional traditions preserves primary vs comparison separation', () => {
    const configPrimary: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'arcana_editorial',
      enabledAdditionalTraditions: ['golden_dawn', 'thoth', 'jungian_lens'],
      interpretationDisplayMode: 'primary',
    };
    const bundlePrimary = getInterpretationBundle({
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
    const bundleComparison = getInterpretationBundle({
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

  it('5. Mode primary uses base system cleanly', () => {
    const bundle = getInterpretationBundle({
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

  it('6. Mode comparison keeps base as primary and returns distinct additional results without merged prose', () => {
    const validBundle = getInterpretationBundle({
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

  it('7. Mode additional_only resolves only standaloneTraditionId and returns undefined if unset without fallback', () => {
    const unsetBundle = getInterpretationBundle({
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

    const setBundle = getInterpretationBundle({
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

  it('9. Missing cards in etteilla, marseille, and rws report status="missing" with zero ARCANA fallback', () => {
    for (const traditionId of ['etteilla', 'marseille', 'rws'] as const) {
      const res = getInterpretation({
        cardId: 'major_05_hierophant',
        traditionId,
        orientation: 'upright',
      });
      expect(res.status).toBe('missing');
      expect(res.interpretation).toBeUndefined();
      expect(res.hasContent).toBe(false);
    }
  });

  it('10. Traditions with supportsReversed=false return unsupported_reversal strictly', () => {
    for (const traditionId of ['golden_dawn', 'marseille', 'thoth', 'french_occult'] as const) {
      const res = getInterpretation({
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

  it('11. Isolates deck symbolism strictly by deckId and includeGeneral flag', () => {
    const marseilleSymbols = getSymbolism('major_01_magician', 'deck_marseille_conver');
    expect(marseilleSymbols.some((s) => s.deckId === 'deck_arcana_rws')).toBe(false);

    const marseilleStrict = getSymbolism('major_01_magician', 'deck_marseille_conver', {
      includeGeneral: false,
    });
    expect(marseilleStrict).toEqual([]);

    const rwsStrict = getSymbolism('major_01_magician', 'deck_arcana_rws', {
      includeGeneral: false,
    });
    expect(rwsStrict.length).toBeGreaterThan(0);
    expect(rwsStrict.every((s) => s.scope === 'deck_specific' && s.deckId === 'deck_arcana_rws')).toBe(
      true
    );
  });

  it('12. Isolates correspondences strictly by traditionId without leaking arcana_editorial', () => {
    const emperorThoth = getCorrespondences('major_04_emperor', 'thoth');
    expect(emperorThoth.length).toBeGreaterThan(0);
    expect(emperorThoth.every((c) => c.traditionId === 'thoth')).toBe(true);
    expect(emperorThoth.some((c) => c.kind === 'hebrew_letter' && c.letterName === 'Tzaddi')).toBe(true);
    expect(emperorThoth.some((c) => c.kind === 'elemental')).toBe(false);

    const foolMarseille = getCorrespondences('major_00_fool', 'marseille');
    expect(foolMarseille).toEqual([]);
  });

  it('13. Isolates psychology profiles to arcana_editorial and jungian_lens only', () => {
    expect(getPsychologyProfile('major_00_fool', 'rws')).toBeUndefined();
    expect(getPsychologyProfile('major_00_fool', 'marseille')).toBeUndefined();
    expect(getPsychologyProfile('major_00_fool', 'golden_dawn')).toBeUndefined();
    expect(getPsychologyProfile('major_00_fool', 'arcana_editorial')).toBeDefined();
    expect(getPsychologyProfile('major_00_fool', 'jungian_lens')).toBeDefined();
  });

  it('14. Preserves trilingual RU/UK/EN texts across traditions, status badges, and snapshot entries', () => {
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

    const fool = CARDS_BY_ID['major-00-fool'];
    const thothEntry = getCardInterpretationEntry(fool, 'upright', undefined, undefined, 'thoth');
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
    const loaded = await loadSettings();
    expect(loaded.baseInterpretationSystem).toBe('rws');
    expect(loaded.enabledAdditionalTraditions).toEqual(['marseille', 'jungian_lens']);
    expect(loaded.interpretationDisplayMode).toBe('comparison');
    expect(loaded.standaloneTraditionId).toBe('marseille');
  });

  it('16. Builds multi-snapshot interpretationSnapshots & statuses without ARCANA leakage', () => {
    const highPriestess = CARDS_BY_ID['major-02-high-priestess'];
    const comparisonSnap = buildCardInterpretationSnapshots(highPriestess, 'upright', {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: ['marseille', 'jungian_lens'],
      interpretationDisplayMode: 'comparison',
    });

    expect(comparisonSnap.interpretationStatuses.rws).toBe('missing');
    expect(comparisonSnap.interpretationStatuses.marseille).toBe('missing');
    expect(comparisonSnap.interpretationStatuses.jungian_lens).toBe('partial');
    expect(comparisonSnap.interpretationSnapshots.rws.ru).not.toContain(
      highPriestess.uprightDetails.general.ru
    );
    expect(comparisonSnap.interpretationSnapshot.ru).toBe(
      comparisonSnap.interpretationSnapshots.rws.ru
    );

    const magician = CARDS_BY_ID['major-01-magician'];
    const standaloneSnap = buildCardInterpretationSnapshots(magician, 'upright', {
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

    const { migrated } = migrateLegacyReadings([legacyReading]);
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

    const fool = CARDS_BY_ID['major-00-fool'];
    const snap = buildCardInterpretationSnapshots(fool, 'upright', {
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

    const exportedJson = await exportAllLocalData();

    // Reset state in fresh storage and re-import
    vi.stubGlobal('window', { localStorage: createMemoryStorage() });
    const imported = await importLocalData(exportedJson);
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

  it('19. Restricts reading synthesis strictly to base systems (arcana_editorial and rws)', () => {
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
      { cardId: 'major-00-fool', orientation: 'upright' as const, revealOrder: 1 },
      { cardId: 'major-01-magician', orientation: 'upright' as const, revealOrder: 2 },
    ];

    for (const tradId of additionals) {
      expect(isSynthesisSupportedForTradition(tradId)).toBe(false);
      expect(synthesizeReading(sampleCards, { traditionId: tradId })).toBeUndefined();
    }

    expect(synthesizeReading(sampleCards, { traditionId: 'arcana_editorial' })).toBeDefined();
    expect(synthesizeReading(sampleCards, { traditionId: 'rws' })).toBeDefined();
  });

  it('20. Reports exact real card coverage across all 8 traditions via getTraditionCoverage', () => {
    const expected: Record<
      TraditionId,
      { full: number; partial: number; missing: number; revFull: number; revPartial: number }
    > = {
      arcana_editorial: { full: 78, partial: 0, missing: 0, revFull: 78, revPartial: 0 },
      rws: { full: 3, partial: 1, missing: 74, revFull: 0, revPartial: 0 },
      golden_dawn: { full: 1, partial: 61, missing: 16, revFull: 0, revPartial: 0 },
      marseille: { full: 2, partial: 0, missing: 76, revFull: 0, revPartial: 0 },
      thoth: { full: 2, partial: 2, missing: 74, revFull: 0, revPartial: 0 },
      etteilla: { full: 1, partial: 0, missing: 77, revFull: 0, revPartial: 0 },
      french_occult: { full: 1, partial: 0, missing: 77, revFull: 0, revPartial: 0 },
      jungian_lens: { full: 0, partial: 22, missing: 56, revFull: 0, revPartial: 22 },
    };

    for (const [tradId, counts] of Object.entries(expected) as Array<
      [TraditionId, (typeof expected)[TraditionId]]
    >) {
      const cov = getTraditionCoverage(tradId);
      expect(cov.totalCards).toBe(78);
      expect(cov.fullCount).toBe(counts.full);
      expect(cov.partialCount).toBe(counts.partial);
      expect(cov.missingCount).toBe(counts.missing);
      expect(cov.reversedFullCount).toBe(counts.revFull);
      expect(cov.reversedPartialCount).toBe(counts.revPartial);
    }
  });
});
