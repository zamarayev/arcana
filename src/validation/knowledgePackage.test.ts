import { describe, expect, it } from 'vitest';
import rawSupplementJson from '../../public/assets/aistudio/card_interpretation_supplement_3baf6760.json';
import rawSupplementSchema from '../../public/assets/aistudio/card-interpretation-supplement.schema_857d57de.json';
import rawSourcesRegistry from '../../public/assets/aistudio/sources_registry_a386a6da.json';
import {
  getAvailableContexts,
  getClaimsAndSources,
  getCorrespondences,
  getCourtRankProfile,
  getDeckForTradition,
  getInterpretation,
  getInterpretationProvenance,
  getMajorEsotericLayer,
  getNumerologyProfilesForCard,
  getPsychologyProfile,
  getSpread,
  getSymbolism,
  getTraditionCoverage,
  resolveCardId,
  resolveText,
} from '../adapters/knowledgeAdapter';
import {
  BASE_INTERPRETATIONS_V4,
  CARDS_V4,
  CARDS_V4_BY_ID,
  EXPANSION_ANALYSIS_RULES,
  EXPANSION_SPREADS,
  KNOWLEDGE_PACKAGE_V4,
  MANIFEST_V4,
  SOLAR_MODEL_V4,
  SOURCES,
  SOURCES_BY_ID,
  SPREADS_V4,
  SUPPLEMENT_V4_1_META,
  SUPPLEMENT_V4_1_RECORDS,
  TRADITIONS,
  TRADITIONS_BY_ID,
  migrateLegacyReadings,
} from '../data/knowledge';
import { synthesizeReading } from '../domain/synthesis';
import type { JsonSchemaNode } from '../domain/schemas/knowledgeSchemas';
import type { ReadingRecord } from '../domain/types';
import type {
  Correspondence,
  NumerologyProfile,
  SynthesisAstNode,
} from '../domain/types/knowledge';
import { validateAstNode } from '../engine/synthesis/astSynthesis';
import { validateAgainstSchema } from './schemaValidator';
import {
  validateKnowledgePackageIntegrity,
  validateSourcesRegistryParity,
  type KnowledgePackageDataset,
} from './integrityValidator';

function cloneDataset(): KnowledgePackageDataset {
  return structuredClone(KNOWLEDGE_PACKAGE_V4);
}

describe('ARCANA Knowledge Package v4.0 — Full Validation & Scenarios', () => {
  it('passes JSON Schema & integrity validation with zero errors on live dataset', () => {
    const report = validateKnowledgePackageIntegrity(KNOWLEDGE_PACKAGE_V4);
    expect(report.errors).toEqual([]);
    expect(report.valid).toBe(true);

    expect(report.summary.cards).toBe(78);
    expect(report.summary.majorCards).toBe(22);
    expect(report.summary.minorNumberedCards).toBe(40);
    expect(report.summary.minorCourtCards).toBe(16);
    expect(report.summary.traditions).toBe(8);
    expect(report.summary.spreads).toBeGreaterThanOrEqual(30);
    expect(report.summary.categoriesCovered).toBe(13);
    expect(SPREADS_V4.length).toBeGreaterThanOrEqual(30);
    expect(SOLAR_MODEL_V4.cardCount).toBe(13);
    expect(SOLAR_MODEL_V4.positions).toHaveLength(13);
    expect(EXPANSION_SPREADS).toHaveLength(7);
    expect(EXPANSION_ANALYSIS_RULES.elementalDignities.ru).toHaveLength(2);
  });

  describe('7 Control Scenarios', () => {
    it('Scenario 1: Fool and Magician across traditions (never fabricates reversed when supportsReversed=false)', () => {
      const foolRws = getInterpretation({
        cardId: 'major_00_fool',
        traditionId: 'rws',
        orientation: 'upright',
      });
      const magusThoth = getInterpretation({
        cardId: 'major_01_magician',
        traditionId: 'thoth',
        orientation: 'upright',
      });
      const magusThothRev = getInterpretation({
        cardId: 'major_01_magician',
        traditionId: 'thoth',
        orientation: 'reversed',
      });
      const foolGdRev = getInterpretation({
        cardId: 'major_00_fool',
        traditionId: 'golden_dawn',
        orientation: 'reversed',
      });

      expect(foolRws.interpretation).toBeDefined();
      expect(magusThoth.interpretation).toBeDefined();
      expect(resolveText(magusThoth.interpretation?.meaning, 'ru').text).not.toBe(
        resolveText(foolRws.interpretation?.meaning, 'ru').text
      );
      expect(magusThothRev.reversalUnsupported).toBe(true);
      expect(foolGdRev.reversalUnsupported).toBe(true);

      // Verify no stored reversed interpretations exist for traditions with supportsReversed=false
      const nonReversalIds = new Set(
        TRADITIONS.filter((t) => !t.supportsReversed).map((t) => t.id)
      );
      const invalidStored = KNOWLEDGE_PACKAGE_V4.interpretations.filter(
        (i) => i.orientation === 'reversed' && nonReversalIds.has(i.traditionId)
      );
      expect(invalidStored).toHaveLength(0);
    });

    it('Scenario 2: Three of Swords and Queen of Cups with psychology, symbolism, court matrix, and decan', () => {
      const threeSwordsPsych = getPsychologyProfile('minor_swords_03_three');
      const threeSwordsSymbols = getSymbolism('minor_swords_03_three');
      const threeSwordsCorr = getCorrespondences('minor_swords_03_three');
      const queenCupsMatrix = getCourtRankProfile('minor_cups_13_queen');
      const queenCupsPsych = getPsychologyProfile('minor_cups_13_queen');

      expect(threeSwordsPsych).toBeDefined();
      expect(threeSwordsSymbols.length).toBeGreaterThan(0);
      expect(threeSwordsCorr.some((c) => c.kind === 'astrological_decan')).toBe(true);
      expect(queenCupsMatrix?.rank).toBe('Queen');
      expect(resolveText(queenCupsMatrix?.asPerson, 'ru').text.length).toBeGreaterThan(10);
      expect(resolveText(queenCupsMatrix?.asEvent, 'uk').text.length).toBeGreaterThan(10);
      expect(resolveText(queenCupsMatrix?.asAdvice, 'en').text.length).toBeGreaterThan(10);
      expect(queenCupsPsych).toBeDefined();
    });

    it('Scenario 3: Kabbalistic correspondences distinguish Golden Dawn vs Thoth vs French Occult', () => {
      const strengthGd = getCorrespondences('major_08_strength', 'golden_dawn');
      const justiceGd = getCorrespondences('major_11_justice', 'golden_dawn');
      const emperorGd = getCorrespondences('major_04_emperor', 'golden_dawn');
      const emperorThoth = getCorrespondences('major_04_emperor', 'thoth');
      const starThoth = getCorrespondences('major_17_star', 'thoth');
      const foolFrench = getCorrespondences('major_00_fool', 'french_occult');

      const strengthHebrew = strengthGd.find((c) => c.kind === 'hebrew_letter');
      const justiceHebrew = justiceGd.find((c) => c.kind === 'hebrew_letter');
      const emperorGdHebrew = emperorGd.find((c) => c.kind === 'hebrew_letter');
      const emperorThothHebrew = emperorThoth.find((c) => c.kind === 'hebrew_letter');
      const starThothHebrew = starThoth.find((c) => c.kind === 'hebrew_letter');
      const foolFrenchHebrew = foolFrench.find((c) => c.kind === 'hebrew_letter');

      expect(strengthHebrew?.kind === 'hebrew_letter' && strengthHebrew.letterName).toBe('Teth');
      expect(justiceHebrew?.kind === 'hebrew_letter' && justiceHebrew.letterName).toBe('Lamed');
      expect(emperorGdHebrew?.kind === 'hebrew_letter' && emperorGdHebrew.letterName).toBe('Heh');
      expect(emperorThothHebrew?.kind === 'hebrew_letter' && emperorThothHebrew.letterName).toBe('Tzaddi');
      expect(starThothHebrew?.kind === 'hebrew_letter' && starThothHebrew.letterName).toBe('Heh');
      expect(
        foolFrenchHebrew?.kind === 'hebrew_letter' && foolFrenchHebrew.letterName.startsWith('Shin')
      ).toBe(true);

      const majorEsoteric = getMajorEsotericLayer('major_01_magician');
      expect(majorEsoteric?.hebrewLetter).toContain('Beth');
    });

    it('Scenario 4: Symbolism across decks keeps deck_specific bound to deckId and separates observation vs interpretation', () => {
      const magicianSymbols = getSymbolism('major_01_magician');
      expect(magicianSymbols.length).toBeGreaterThan(0);
      for (const sym of magicianSymbols) {
        if (sym.scope === 'deck_specific') {
          expect(sym.deckId).toBeTruthy();
        }
        expect(resolveText(sym.visualObservation, 'ru').text).not.toBe(
          resolveText(sym.interpretation, 'ru').text
        );
      }
    });

    it('Scenario 5: Numerology profiles cover numbered Minor (1-10) and Major reduction', () => {
      const aceNum = getNumerologyProfilesForCard('minor_wands_01_ace');
      const tenNum = getNumerologyProfilesForCard('minor_pentacles_10_ten');
      const hermitNum = getNumerologyProfilesForCard('major_09_hermit');
      const sunNum = getNumerologyProfilesForCard('major_19_sun');

      expect(aceNum).toHaveLength(1);
      expect(aceNum[0].numberValue).toBe(1);
      expect(tenNum[0].numberValue).toBe(10);
      expect(hermitNum[0].targetType).toBe('card');
      expect(sunNum[0].reduction?.reducedTo).toBe(1);
    });

    it('Scenario 6: Spread with linked positions validates relationships and drawingOrder', () => {
      const celtic = getSpread('spread-celtic-cross');
      expect(celtic).toBeDefined();
      expect(celtic?.cardCount).toBe(10);
      expect(celtic?.positions).toHaveLength(10);
      expect(celtic?.relationships.length).toBeGreaterThanOrEqual(2);
      const posIds = new Set(celtic?.positions.map((p) => p.id));
      for (const rel of celtic?.relationships ?? []) {
        expect(posIds.has(rel.fromPositionId)).toBe(true);
        expect(posIds.has(rel.toPositionId)).toBe(true);
      }

      const claimsRes = getClaimsAndSources(KNOWLEDGE_PACKAGE_V4.claims.map((c) => c.id));
      expect(claimsRes.claims.length).toBeGreaterThan(0);
      expect(claimsRes.sources.length).toBeGreaterThan(0);
    });

    it('Scenario 7: 3-card synthesis with mixed orientations integrates elements, ratio, AST, and prompt payload', () => {
      const synthesis = synthesizeReading(
        [
          { cardId: 'major-00-fool', orientation: 'upright', revealOrder: 1 },
          { cardId: 'major-01-magician', orientation: 'reversed', revealOrder: 2 },
          { cardId: 'pentacles-01-ace', orientation: 'upright', revealOrder: 3 },
        ],
        {
          traditionId: 'rws',
          contextKey: 'career',
          spreadName: { ru: 'Три карты', uk: 'Три карти', en: 'Three Cards' },
          question: 'Как развивать проект?',
        }
      );

      expect(synthesis).toBeDefined();
      expect(synthesis?.keyCombinations.length).toBeGreaterThanOrEqual(1);
      expect(synthesis?.majorArcanaRatioBand?.band).toBe('1-2');
      expect(synthesis?.elementalBalances?.missingElements).toContain('water');
      expect(synthesis?.dynamicInsights && synthesis.dynamicInsights.length).toBeGreaterThan(0);
      expect(synthesis?.aiSynthesisPrompt?.ru).toContain('Как развивать проект?');
      expect(synthesis?.aiSynthesisPrompt?.uk).toContain('Три карти');
      expect(synthesis?.aiSynthesisPrompt?.en).toContain('Three Cards');
    });
  });

  describe('14 Negative Validation Tests', () => {
    it('1. Rejects Major Arcana card that defines suit', () => {
      const ds = cloneDataset();
      (ds.cards[0] as unknown as Record<string, unknown>).suit = 'wands';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('2. Rejects Minor Arcana card missing suit or rank', () => {
      const ds = cloneDataset();
      const minorIdx = ds.cards.findIndex((c) => c.arcanaType === 'minor');
      delete (ds.cards[minorIdx] as unknown as Record<string, unknown>).rank;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('3. Rejects invalid card number (Major 25 or Minor 15)', () => {
      const ds = cloneDataset();
      ds.cards[0].number = 25;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('4. Rejects duplicate card ID', () => {
      const ds = cloneDataset();
      ds.cards[1].id = ds.cards[0].id;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('Duplicate card id'))).toBe(true);
    });

    it('5. Rejects nonexistent sourceRefs, claimRefs, traditionId, or cardId', () => {
      const ds = cloneDataset();
      ds.interpretations[0].claimRefs.push('claim_missing_404');
      ds.interpretations[0].traditionId = 'nonexistent_trad' as typeof ds.interpretations[0]['traditionId'];
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('6. Rejects deck_specific symbol without valid deckId', () => {
      const ds = cloneDataset();
      const sym = ds.symbols.find((s) => s.scope === 'deck_specific');
      if (sym) {
        (sym as unknown as { deckId?: string }).deckId = undefined;
      }
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('7. Rejects incompatible Correspondence (e.g., hebrew_letter attached to Minor Arcana)', () => {
      const ds = cloneDataset();
      const minor = CARDS_V4.find((c) => c.arcanaType === 'minor')!;
      const badCorr: Correspondence = {
        id: 'corr_bad_hebrew_on_minor',
        cardId: minor.id,
        traditionId: 'golden_dawn',
        kind: 'hebrew_letter',
        letterName: 'Aleph',
        hebrewChar: 'א',
        claimRefs: [ds.claims[0].id],
      };
      ds.correspondences.push(badCorr);
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('8. Rejects incompatible NumerologyProfile (nonexistent card ref or invalid numberValue)', () => {
      const ds = cloneDataset();
      const badNum: NumerologyProfile = {
        id: 'num_bad_card_ref',
        targetType: 'card',
        targetRef: 'major_99_missing',
        system: 'arcana_editorial',
        archetype: ds.numerologyProfiles[0].archetype,
        meaning: ds.numerologyProfiles[0].meaning,
        claimRefs: [ds.claims[0].id],
      };
      ds.numerologyProfiles.push(badNum);
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('9. Rejects nonexistent position ID in SpreadV4.relationships', () => {
      const ds = cloneDataset();
      const spreadWithRel = ds.spreads.find((s) => s.relationships.length > 0)!;
      spreadWithRel.relationships[0].toPositionId = 'pos_does_not_exist';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('10. Rejects duplicate drawingOrder in SpreadV4', () => {
      const ds = cloneDataset();
      const multi = ds.spreads.find((s) => s.drawingOrder.length >= 2)!;
      multi.drawingOrder[1] = multi.drawingOrder[0];
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('11. Rejects empty args in AST AND / OR operators', () => {
      const emptyAnd: SynthesisAstNode = { op: 'and', args: [] };
      const emptyOr: SynthesisAstNode = { op: 'or', args: [] };
      expect(validateAstNode(emptyAnd).valid).toBe(false);
      expect(validateAstNode(emptyOr).valid).toBe(false);
    });

    it('12. Rejects overly deep AST (depth > 5)', () => {
      const deepAst: SynthesisAstNode = {
        op: 'not',
        arg: {
          op: 'not',
          arg: {
            op: 'not',
            arg: {
              op: 'not',
              arg: {
                op: 'not',
                arg: { op: 'eq', field: 'cardCount', value: 3 },
              },
            },
          },
        },
      };
      const check = validateAstNode(deepAst);
      expect(check.valid).toBe(false);
      expect(check.errors.some((e) => e.includes('exceeds max allowed depth'))).toBe(true);
    });

    it('13. Rejects invalid Claim (missing sourceRefs or invalid confidence)', () => {
      const ds = cloneDataset();
      ds.claims[0].sourceRefs = [];
      (ds.claims[0] as unknown as { confidence: string }).confidence = 'certain_magic';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('14. Rejects SolarModel with cardCount !== 13 or positions.length !== 13', () => {
      const ds = cloneDataset();
      ds.solarModel.positions.pop();
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });
  });

  describe('Legacy Data Migration', () => {
    it('preserves snapshots, notes, and tags while resolving legacy IDs and logging unmapped IDs', () => {
      const legacyReading: ReadingRecord = {
        id: 'legacy-read-1',
        kind: 'spread',
        spreadId: 'three-cards',
        spreadVersion: '1.0.0',
        spreadName: { ru: 'Три карты', uk: 'Три карти' },
        cards: [
          {
            positionId: 'p1',
            positionKey: 'past',
            positionName: { ru: 'Прошлое', uk: 'Минуле' },
            positionDescription: { ru: 'Что привело', uk: 'Що привело' },
            cardId: 'major-0',
            cardName: { ru: 'Шут', uk: 'Блазень' },
            orientation: 'upright',
            revealOrder: 1,
            interpretationSnapshot: { ru: 'Снимок трактовки 1', uk: 'Знімок 1' },
          },
          {
            positionId: 'p2',
            positionKey: 'present',
            positionName: { ru: 'Настоящее', uk: 'Теперішнє' },
            positionDescription: { ru: 'Сейчас', uk: 'Зараз' },
            cardId: 'pentacles-king',
            cardName: { ru: 'Король Пентаклей', uk: 'Король Пентаклів' },
            orientation: 'reversed',
            revealOrder: 2,
            interpretationSnapshot: { ru: 'Снимок трактовки 2', uk: 'Знімок 2' },
          },
          {
            positionId: 'p3',
            positionKey: 'future',
            positionName: { ru: 'Будущее', uk: 'Майбутнє' },
            positionDescription: { ru: 'Далее', uk: 'Далі' },
            cardId: 'custom-unmapped-card',
            cardName: { ru: 'Кастом', uk: 'Кастом' },
            orientation: 'upright',
            revealOrder: 3,
            interpretationSnapshot: { ru: 'Снимок 3', uk: 'Знімок 3' },
          },
        ],
        note: 'Важная заметка пользователя',
        tags: ['карьера', 'проверка'],
        isFavorite: true,
        createdAt: '2026-01-15T10:00:00.000Z',
        updatedAt: '2026-01-15T10:05:00.000Z',
        revision: 2,
        syncStatus: 'local-only',
      };

      const { migrated, issues } = migrateLegacyReadings([legacyReading]);
      expect(migrated).toHaveLength(1);
      expect(migrated[0].note).toBe('Важная заметка пользователя');
      expect(migrated[0].tags).toEqual(['карьера', 'проверка']);
      expect(migrated[0].cards[0].cardId).toBe('major-00-fool');
      expect(resolveCardId(migrated[0].cards[0].cardId)).toBe('major_00_fool');
      expect(migrated[0].cards[0].interpretationSnapshot.ru).toBe('Снимок трактовки 1');
      expect(migrated[0].cards[1].cardId).toBe('pentacles-14-king');
      expect(resolveCardId(migrated[0].cards[1].cardId)).toBe('minor_pentacles_14_king');
      expect(migrated[0].cards[2].cardId).toBe('custom-unmapped-card');

      expect(issues.some((i) => i.legacyId === 'custom-unmapped-card' && i.severity === 'warning')).toBe(
        true
      );
    });
  });

  describe('ARCANA Knowledge Expansion v4.1 — Schema, Provenance & Coverage', () => {
    it('validates all 490 supplement records against v4.1 JSON Schema, canonical cardIds, sourceRefs, and locale hygiene', () => {
      expect(MANIFEST_V4.packageVersion).toBe('4.2.0');
      expect(MANIFEST_V4.modules.some((m) => m.id === 'supplement_v4_1' && m.recordCount === 490)).toBe(
        true
      );
      expect(SUPPLEMENT_V4_1_META.totalRecords).toBe(490);
      expect(SUPPLEMENT_V4_1_RECORDS).toHaveLength(490);

      const supplementSchema = rawSupplementSchema as unknown as JsonSchemaNode;
      const baseKeys = new Set(
        BASE_INTERPRETATIONS_V4.map((i) => `${i.cardId}::${i.traditionId}::${i.orientation}`)
      );
      const seenSupplementKeys = new Set<string>();
      const countsByKey: Record<string, number> = {};

      for (const record of rawSupplementJson.records) {
        const schemaCheck = validateAgainstSchema(record, supplementSchema, `record[${record.id}]`);
        expect(schemaCheck.errors).toEqual([]);
        expect(schemaCheck.valid).toBe(true);

        expect(CARDS_V4_BY_ID[record.cardId as keyof typeof CARDS_V4_BY_ID]).toBeDefined();
        const trad = TRADITIONS_BY_ID[record.traditionId as keyof typeof TRADITIONS_BY_ID];
        expect(trad).toBeDefined();

        if (record.orientation === 'reversed') {
          expect(trad.supportsReversed).toBe(true);
        }

        const compositeKey = `${record.cardId}::${record.traditionId}::${record.orientation}`;
        expect(seenSupplementKeys.has(compositeKey)).toBe(false);
        expect(baseKeys.has(compositeKey)).toBe(false);
        seenSupplementKeys.add(compositeKey);

        for (const sRef of record.provenance.sourceRefs) {
          expect(SOURCES_BY_ID[sRef]).toBeDefined();
        }

        expect(record.content.meaning.uk).not.toMatch(/[ыэёъЫЭЁЪ]/);
        expect(record.content.meaning.en).not.toMatch(/[\u0400-\u04FF]/);

        const bucket = `${record.traditionId}:${record.orientation}`;
        countsByKey[bucket] = (countsByKey[bucket] ?? 0) + 1;
      }

      expect(countsByKey).toEqual({
        'rws:upright': 75,
        'rws:reversed': 78,
        'golden_dawn:upright': 77,
        'thoth:upright': 76,
        'marseille:upright': 20,
        'etteilla:upright': 15,
        'etteilla:reversed': 16,
        'french_occult:upright': 21,
        'jungian_lens:upright': 56,
        'jungian_lens:reversed': 56,
      });

      expect(rawSourcesRegistry.sources).toHaveLength(SOURCES.length);
      expect(SOURCES).toHaveLength(20);
      expect(
        validateSourcesRegistryParity(SOURCES, rawSourcesRegistry.sources)
      ).toEqual([]);

      const regIds = new Set(rawSourcesRegistry.sources.map((s) => s.id));
      for (const src of SOURCES) {
        expect(regIds.has(src.id)).toBe(true);
      }

      for (const regSrc of rawSourcesRegistry.sources) {
        expect(SOURCES_BY_ID[regSrc.id]).toBeDefined();
        if (regSrc.url) {
          expect(SOURCES_BY_ID[regSrc.id].url).toBe(regSrc.url);
        } else {
          expect(SOURCES_BY_ID[regSrc.id].url).toBeUndefined();
        }
      }

      const addedRegistryIds = [
        'src-golden-dawn-regardie',
        'src-marseille-converse',
        'src-french-occult-levi-papus',
        'src-jung-archetypes',
        'src-arcana-library-v1',
        'src-arcana-expansion-v1',
        'src-arcana-editorial-v4',
      ];
      for (const id of addedRegistryIds) {
        const regEntry = rawSourcesRegistry.sources.find((s) => s.id === id) as Record<
          string,
          unknown
        >;
        const runtimeSrc = SOURCES_BY_ID[id];
        expect(regEntry).toBeDefined();
        expect(regEntry.author).toBe(runtimeSrc.author);
        expect(regEntry.title).toBe(runtimeSrc.title);
        expect(regEntry.date).toBe(String(runtimeSrc.year));
        expect(regEntry.publisher).toBe(runtimeSrc.publisher);
        expect(regEntry.sourceType).toBe(runtimeSrc.sourceType);
        expect(regEntry.license).toBe(runtimeSrc.license);
        expect(regEntry.url).toBeUndefined();
        expect(regEntry.supports).toBeUndefined();
        expect(regEntry.usage).toBeUndefined();

        const groundedTraditions = Array.from(
          new Set([
            ...KNOWLEDGE_PACKAGE_V4.claims
              .filter((c) => c.sourceRefs.includes(id))
              .map((c) => c.traditionId),
            ...TRADITIONS.filter((t) => t.sourceRefs.includes(id)).map((t) => t.id),
          ])
        ).sort();
        expect([...((regEntry.traditions as string[]) ?? [])].sort()).toEqual(groundedTraditions);
      }
    });

    it('reaches exact v4.1 tradition coverage, Book T court correspondences, and honest Etteilla/Marseille/Jungian limits', () => {
      // Golden Dawn reaches 78/78 full including Book T Court elemental attributions
      const gdCov = getTraditionCoverage('golden_dawn');
      expect(gdCov.fullCount).toBe(78);
      expect(gdCov.partialCount).toBe(0);
      expect(gdCov.missingCount).toBe(0);
      expect(gdCov.reversedFullCount).toBe(0);

      const gdKingWandsCorr = getCorrespondences('minor_wands_14_king', 'golden_dawn');
      expect(gdKingWandsCorr.some((c) => c.kind === 'elemental')).toBe(true);
      const gdKingWandsInterp = getInterpretation({
        cardId: 'minor_wands_14_king',
        traditionId: 'golden_dawn',
        orientation: 'upright',
      });
      expect(gdKingWandsInterp.status).toBe('full');

      // Etteilla preserves confirmed #78 + 15 Majors in review status and leaves Creation slots missing
      const etteillaFoolRev = getInterpretation({
        cardId: 'major_00_fool',
        traditionId: 'etteilla',
        orientation: 'reversed',
      });
      expect(etteillaFoolRev.status).toBe('full');
      const etteillaEmpress = getInterpretation({
        cardId: 'major_03_empress',
        traditionId: 'etteilla',
        orientation: 'upright',
      });
      expect(etteillaEmpress.status).toBe('missing');

      // French Occult covers 22 Majors (preserving v4.0 Fool and adding 21 v4.1 Majors separating Lévi & Papus), leaving Minors missing
      const foFool = getInterpretation({
        cardId: 'major_00_fool',
        traditionId: 'french_occult',
        orientation: 'upright',
      });
      expect(foFool.status).toBe('full');
      expect(resolveText(foFool.interpretation?.meaning, 'en').text).toContain('Papus');

      const foMagician = getInterpretation({
        cardId: 'major_01_magician',
        traditionId: 'french_occult',
        orientation: 'upright',
      });
      expect(foMagician.status).toBe('full');
      expect(resolveText(foMagician.interpretation?.meaning, 'en').text).toContain('Lévi');
      expect(resolveText(foMagician.interpretation?.meaning, 'en').text).toContain('Papus');
      expect(
        getInterpretation({
          cardId: 'minor_cups_02_two',
          traditionId: 'french_occult',
          orientation: 'upright',
        }).status
      ).toBe('missing');

      // Jungian Lens covers all 78 cards upright & reversed strictly as partial reflective lens
      const jungCov = getTraditionCoverage('jungian_lens');
      expect(jungCov.fullCount).toBe(0);
      expect(jungCov.partialCount).toBe(78);
      expect(jungCov.reversedFullCount).toBe(0);
      expect(jungCov.reversedPartialCount).toBe(78);
    });
  });

  describe('ARCANA Knowledge Package v4.2 — Encyclopedia Depth, Provenance & Adapter Coverage', () => {
    it('integrates exact v4.2 record counts across interpretations, symbolism, psychology, correspondences, and synthesis rules', () => {
      expect(KNOWLEDGE_PACKAGE_V4.interpretations).toHaveLength(700);
      expect(KNOWLEDGE_PACKAGE_V4.symbols).toHaveLength(416);
      expect(KNOWLEDGE_PACKAGE_V4.psychologyProfiles).toHaveLength(156);
      expect(KNOWLEDGE_PACKAGE_V4.correspondences).toHaveLength(501);
      expect(KNOWLEDGE_PACKAGE_V4.synthesisRules).toHaveLength(94);

      const contextProvenanceTotal = KNOWLEDGE_PACKAGE_V4.interpretations.reduce(
        (sum, interp) => sum + Object.keys(interp.contextProvenance ?? {}).length,
        0
      );
      expect(contextProvenanceTotal).toBe(3424);

      expect(MANIFEST_V4.modules.some((m) => m.id === 'thematic_interpretations_v4_2' && m.recordCount === 3424)).toBe(
        true
      );
      expect(MANIFEST_V4.modules.some((m) => m.id === 'visual_symbolism_v4_2' && m.recordCount === 334)).toBe(
        true
      );
      expect(MANIFEST_V4.modules.some((m) => m.id === 'psychology_profiles_v4_2' && m.recordCount === 134)).toBe(
        true
      );
      expect(MANIFEST_V4.modules.some((m) => m.id === 'tradition_correspondences_v4_2' && m.recordCount === 262)).toBe(
        true
      );
      expect(MANIFEST_V4.modules.some((m) => m.id === 'card_combinations_v4_2' && m.recordCount === 60)).toBe(
        true
      );
    });

    it('preserves per-record provenance and contextProvenance granularity without flattening origins', () => {
      const supplementKeys = new Set(
        SUPPLEMENT_V4_1_RECORDS.map((r) => `${r.cardId}::${r.traditionId}::${r.orientation}`)
      );
      const supplementInterps = KNOWLEDGE_PACKAGE_V4.interpretations.filter((i) =>
        supplementKeys.has(`${i.cardId}::${i.traditionId}::${i.orientation}`)
      );
      expect(supplementInterps).toHaveLength(490);
      expect(supplementInterps.every((i) => Boolean(i.provenance && i.provenance.sourceRefs.length > 0))).toBe(
        true
      );
      expect(supplementInterps.some((i) => i.editorialStatus === 'review')).toBe(true);
      expect(supplementInterps.some((i) => i.provenance?.origin === 'editorial_interpretation')).toBe(
        true
      );
      expect(supplementInterps.some((i) => i.provenance?.origin === 'primary_source')).toBe(true);

      // RWS Fool upright preserves primary_source/approved for general context (Waite 1910)
      // while differentiating love/career/finance/self_discovery as editorial_interpretation/review
      const rwsFool = getInterpretation({
        cardId: 'major_00_fool',
        traditionId: 'rws',
        orientation: 'upright',
      });
      const rwsGeneralProv = getInterpretationProvenance(rwsFool.interpretation, 'general');
      const rwsCareerProv = getInterpretationProvenance(rwsFool.interpretation, 'career');
      expect(rwsGeneralProv?.origin).toBe('primary_source');
      expect(rwsGeneralProv?.editorialStatus).toBe('approved');
      expect(rwsCareerProv?.origin).toBe('editorial_interpretation');
      expect(rwsCareerProv?.editorialStatus).toBe('review');

      const arcanaContexts = getAvailableContexts(
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'arcana_editorial',
          orientation: 'upright',
        }).interpretation
      );
      expect(arcanaContexts).toHaveLength(12);
    });

    it('exposes accurate v4.2 deck mapping and deep coverage stats via knowledgeAdapter', () => {
      expect(getDeckForTradition('arcana_editorial')).toBe('deck_arcana_rws');
      expect(getDeckForTradition('rws')).toBe('deck_rws_1909');
      expect(getDeckForTradition('marseille')).toBe('deck_marseille_conver');
      expect(getDeckForTradition('thoth')).toBe('deck_thoth_harris');
      expect(getDeckForTradition('golden_dawn')).toBeUndefined();

      const thothCov = getTraditionCoverage('thoth');
      expect(thothCov.correspondenceCount).toBe(162);
      expect(thothCov.thematicContextCount).toBe(312);
      expect(thothCov.symbolismCount).toBeGreaterThan(0);

      const jungCov = getTraditionCoverage('jungian_lens');
      expect(jungCov.psychologyCount).toBe(78);
      expect(jungCov.thematicContextCount).toBe(624);

      const frenchCov = getTraditionCoverage('french_occult');
      expect(frenchCov.correspondenceCount).toBe(57);
      expect(frenchCov.thematicContextCount).toBe(88);

      const marseilleCov = getTraditionCoverage('marseille');
      expect(marseilleCov.correspondenceCount).toBe(0);
      expect(marseilleCov.thematicContextCount).toBe(88);
    });

    it('rejects records whose provenance.sourceRefs reference nonexistent sources', () => {
      const ds = cloneDataset();
      const target = ds.interpretations.find((i) => i.provenance)!;
      target.provenance = {
        ...target.provenance!,
        sourceRefs: ['src-nonexistent-404'],
      };
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('src-nonexistent-404'))).toBe(true);
    });

    it('rejects curated_combination rule missing provenance', () => {
      const ds = cloneDataset();
      const rule = ds.synthesisRules.find((r) => r.kind === 'curated_combination')!;
      delete rule.provenance;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes(rule.id) && e.includes('provenance'))).toBe(true);
    });

    it('rejects SynthesisRule referencing nonexistent card in AST has_pair / contains_card', () => {
      const ds = cloneDataset();
      const rule = ds.synthesisRules.find((r) => r.condition.op === 'has_pair')!;
      rule.condition = {
        op: 'has_pair',
        cardA: 'major_99_nonexistent',
        cardB: 'major_01_magician',
      };
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('major_99_nonexistent'))).toBe(true);
    });

    it('rejects SynthesisRule with empty or nonexistent applicableTraditions / applicableContexts', () => {
      const ds = cloneDataset();
      const rule = ds.synthesisRules[0];
      rule.applicableTraditions = [];
      rule.applicableContexts = ['nonexistent_context' as typeof rule.applicableContexts extends infer _ ? never : never];
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('applicableTraditions'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('nonexistent_context'))).toBe(true);
    });

    it('rejects orphan or rejected contextProvenance on Interpretation', () => {
      const ds = cloneDataset();
      const interp = ds.interpretations.find((i) => i.contexts.general && i.contextProvenance?.general)!;
      interp.contextProvenance!.advice = {
        ...interp.contextProvenance!.general!,
        editorialStatus: 'rejected',
      };
      delete interp.contexts.advice;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('orphan contextProvenance["advice"]'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('editorialStatus="rejected"'))).toBe(true);
    });

    it('rejects Deck or SymbolElement with nonexistent traditionId', () => {
      const ds = cloneDataset();
      ds.decks[0].traditionId = 'unknown_tradition' as typeof ds.decks[0]['traditionId'];
      ds.symbols[0].traditionId = 'unknown_symbol_tradition' as NonNullable<typeof ds.symbols[0]['traditionId']>;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('unknown_tradition'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('unknown_symbol_tradition'))).toBe(true);
    });

    it('rejects source registry parity mismatch or bidirectional URL drift', () => {
      const ds = cloneDataset();
      const rep = validateKnowledgePackageIntegrity(ds, {
        registrySources: rawSourcesRegistry.sources
          .filter((s) => s.id !== 'src-arcana-editorial-v4')
          .map((s) => {
            if (s.id === 'src-waite-1910') return { ...s, url: 'https://example.org/drift' };
            if (s.id === 'src-dummett-1981') return { ...s, url: undefined };
            if (s.id === 'src-golden-dawn-regardie') return { ...s, url: 'https://example.org/invented' };
            return s;
          }),
      });
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('src-arcana-editorial-v4'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('src-waite-1910') && e.includes('URL mismatch'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('src-dummett-1981') && e.includes('URL mismatch'))).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-golden-dawn-regardie') && e.includes('URL mismatch'))
      ).toBe(true);
    });
  });
});



