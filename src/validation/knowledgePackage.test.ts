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
  loadBaseInterpretationsV4,
  loadCardsV4Array,
  loadCardsV4ById,
  loadExpansionModule,
  loadKnowledgePackageV4,
  loadSpreadsV4,
  loadSupplementV41,
  MANIFEST_V4,
  SOLAR_MODEL_V4,
  SOURCES,
  SOURCES_BY_ID,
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

async function cloneDataset(): Promise<KnowledgePackageDataset> {
  return structuredClone(await loadKnowledgePackageV4());
}

describe('ARCANA Knowledge Package v4.0 — Full Validation & Scenarios', () => {
  it('passes JSON Schema & integrity validation with zero errors on live dataset', async () => {
    const [pkg, expansion, spreadsV4] = await Promise.all([
      loadKnowledgePackageV4(),
      loadExpansionModule(),
      loadSpreadsV4(),
    ]);
    const report = validateKnowledgePackageIntegrity(pkg);
    expect(report.errors).toEqual([]);
    expect(report.valid).toBe(true);

    expect(report.summary.cards).toBe(78);
    expect(report.summary.majorCards).toBe(22);
    expect(report.summary.minorNumberedCards).toBe(40);
    expect(report.summary.minorCourtCards).toBe(16);
    expect(report.summary.traditions).toBe(8);
    expect(report.summary.spreads).toBeGreaterThanOrEqual(30);
    expect(report.summary.categoriesCovered).toBe(13);
    expect(spreadsV4.length).toBeGreaterThanOrEqual(30);
    expect(SOLAR_MODEL_V4.cardCount).toBe(13);
    expect(SOLAR_MODEL_V4.positions).toHaveLength(13);
    expect(expansion.spreads).toHaveLength(7);
    expect(expansion.analysisRules.elementalDignities.ru).toHaveLength(2);
  });

  describe('7 Control Scenarios', () => {
    it('Scenario 1: Fool and Magician across traditions (never fabricates reversed when supportsReversed=false)', async () => {
      const [foolRws, magusThoth, magusThothRev, foolGdRev, pkg] = await Promise.all([
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'rws',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_01_magician',
          traditionId: 'thoth',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_01_magician',
          traditionId: 'thoth',
          orientation: 'reversed',
        }),
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'golden_dawn',
          orientation: 'reversed',
        }),
        loadKnowledgePackageV4(),
      ]);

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
      const invalidStored = pkg.interpretations.filter(
        (i) => i.orientation === 'reversed' && nonReversalIds.has(i.traditionId)
      );
      expect(invalidStored).toHaveLength(0);
    });

    it('Scenario 2: Three of Swords and Queen of Cups with psychology, symbolism, court matrix, and decan', async () => {
      const [
        threeSwordsPsych,
        threeSwordsSymbols,
        threeSwordsCorr,
        queenCupsMatrix,
        queenCupsPsych,
      ] = await Promise.all([
        getPsychologyProfile('minor_swords_03_three'),
        getSymbolism('minor_swords_03_three'),
        getCorrespondences('minor_swords_03_three'),
        getCourtRankProfile('minor_cups_13_queen'),
        getPsychologyProfile('minor_cups_13_queen'),
      ]);

      expect(threeSwordsPsych).toBeDefined();
      expect(threeSwordsSymbols.length).toBeGreaterThan(0);
      expect(threeSwordsCorr.some((c) => c.kind === 'astrological_decan')).toBe(true);
      expect(queenCupsMatrix?.rank).toBe('Queen');
      expect(resolveText(queenCupsMatrix?.asPerson, 'ru').text.length).toBeGreaterThan(10);
      expect(resolveText(queenCupsMatrix?.asEvent, 'uk').text.length).toBeGreaterThan(10);
      expect(resolveText(queenCupsMatrix?.asAdvice, 'en').text.length).toBeGreaterThan(10);
      expect(queenCupsPsych).toBeDefined();
    });

    it('Scenario 3: Kabbalistic correspondences distinguish Golden Dawn vs Thoth vs French Occult', async () => {
      const [
        strengthGd,
        justiceGd,
        emperorGd,
        emperorThoth,
        starThoth,
        foolFrench,
        majorEsoteric,
      ] = await Promise.all([
        getCorrespondences('major_08_strength', 'golden_dawn'),
        getCorrespondences('major_11_justice', 'golden_dawn'),
        getCorrespondences('major_04_emperor', 'golden_dawn'),
        getCorrespondences('major_04_emperor', 'thoth'),
        getCorrespondences('major_17_star', 'thoth'),
        getCorrespondences('major_00_fool', 'french_occult'),
        getMajorEsotericLayer('major_01_magician'),
      ]);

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

      expect(majorEsoteric?.hebrewLetter).toContain('Beth');
    });

    it('Scenario 4: Symbolism across decks keeps deck_specific bound to deckId and separates observation vs interpretation', async () => {
      const magicianSymbols = await getSymbolism('major_01_magician');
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

    it('Scenario 5: Numerology profiles cover numbered Minor (1-10) and Major reduction', async () => {
      const [aceNum, tenNum, hermitNum, sunNum] = await Promise.all([
        getNumerologyProfilesForCard('minor_wands_01_ace'),
        getNumerologyProfilesForCard('minor_pentacles_10_ten'),
        getNumerologyProfilesForCard('major_09_hermit'),
        getNumerologyProfilesForCard('major_19_sun'),
      ]);

      expect(aceNum).toHaveLength(1);
      expect(aceNum[0].numberValue).toBe(1);
      expect(tenNum[0].numberValue).toBe(10);
      expect(hermitNum[0].targetType).toBe('card');
      expect(sunNum[0].reduction?.reducedTo).toBe(1);
    });

    it('Scenario 6: Spread with linked positions validates relationships and drawingOrder', async () => {
      const celtic = await getSpread('spread-celtic-cross');
      expect(celtic).toBeDefined();
      expect(celtic?.cardCount).toBe(10);
      expect(celtic?.positions).toHaveLength(10);
      expect(celtic?.relationships.length).toBeGreaterThanOrEqual(2);
      const posIds = new Set(celtic?.positions.map((p) => p.id));
      for (const rel of celtic?.relationships ?? []) {
        expect(posIds.has(rel.fromPositionId)).toBe(true);
        expect(posIds.has(rel.toPositionId)).toBe(true);
      }

      const pkg = await loadKnowledgePackageV4();
      const claimsRes = getClaimsAndSources(pkg.claims.map((c) => c.id));
      expect(claimsRes.claims.length).toBeGreaterThan(0);
      expect(claimsRes.sources.length).toBeGreaterThan(0);
    });

    it('Scenario 7: 3-card synthesis with mixed orientations integrates elements, ratio, AST, and prompt payload', async () => {
      const synthesis = await synthesizeReading(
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
    it('1. Rejects Major Arcana card that defines suit', async () => {
      const ds = await cloneDataset();
      (ds.cards[0] as unknown as Record<string, unknown>).suit = 'wands';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('2. Rejects Minor Arcana card missing suit or rank', async () => {
      const ds = await cloneDataset();
      const minorIdx = ds.cards.findIndex((c) => c.arcanaType === 'minor');
      delete (ds.cards[minorIdx] as unknown as Record<string, unknown>).rank;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('3. Rejects invalid card number (Major 25 or Minor 15)', async () => {
      const ds = await cloneDataset();
      ds.cards[0].number = 25;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('4. Rejects duplicate card ID', async () => {
      const ds = await cloneDataset();
      ds.cards[1].id = ds.cards[0].id;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('Duplicate card id'))).toBe(true);
    });

    it('5. Rejects nonexistent sourceRefs, claimRefs, traditionId, or cardId', async () => {
      const ds = await cloneDataset();
      ds.interpretations[0].claimRefs.push('claim_missing_404');
      ds.interpretations[0].traditionId = 'nonexistent_trad' as typeof ds.interpretations[0]['traditionId'];
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('6. Rejects deck_specific symbol without valid deckId', async () => {
      const ds = await cloneDataset();
      const sym = ds.symbols.find((s) => s.scope === 'deck_specific');
      if (sym) {
        (sym as unknown as { deckId?: string }).deckId = undefined;
      }
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('7. Rejects incompatible Correspondence (e.g., hebrew_letter attached to Minor Arcana)', async () => {
      const [ds, cardsV4] = await Promise.all([cloneDataset(), loadCardsV4Array()]);
      const minor = cardsV4.find((c) => c.arcanaType === 'minor')!;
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

    it('8. Rejects incompatible NumerologyProfile (nonexistent card ref or invalid numberValue)', async () => {
      const ds = await cloneDataset();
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

    it('9. Rejects nonexistent position ID in SpreadV4.relationships', async () => {
      const ds = await cloneDataset();
      const spreadWithRel = ds.spreads.find((s) => s.relationships.length > 0)!;
      spreadWithRel.relationships[0].toPositionId = 'pos_does_not_exist';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('10. Rejects duplicate drawingOrder in SpreadV4', async () => {
      const ds = await cloneDataset();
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

    it('13. Rejects invalid Claim (missing sourceRefs or invalid confidence)', async () => {
      const ds = await cloneDataset();
      ds.claims[0].sourceRefs = [];
      (ds.claims[0] as unknown as { confidence: string }).confidence = 'certain_magic';
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });

    it('14. Rejects SolarModel with cardCount !== 13 or positions.length !== 13', async () => {
      const ds = await cloneDataset();
      ds.solarModel.positions.pop();
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
    });
  });

  describe('Legacy Data Migration', () => {
    it('preserves snapshots, notes, and tags while resolving legacy IDs and logging unmapped IDs', async () => {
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

      const { migrated, issues } = await migrateLegacyReadings([legacyReading]);
      expect(migrated).toHaveLength(1);
      expect(migrated[0].note).toBe('Важная заметка пользователя');
      expect(migrated[0].tags).toEqual(['карьера', 'проверка']);
      expect(migrated[0].cards[0].cardId).toBe('major-00-fool');
      expect(await resolveCardId(migrated[0].cards[0].cardId)).toBe('major_00_fool');
      expect(migrated[0].cards[0].interpretationSnapshot.ru).toBe('Снимок трактовки 1');
      expect(migrated[0].cards[1].cardId).toBe('pentacles-14-king');
      expect(await resolveCardId(migrated[0].cards[1].cardId)).toBe('minor_pentacles_14_king');
      expect(migrated[0].cards[2].cardId).toBe('custom-unmapped-card');

      expect(issues.some((i) => i.legacyId === 'custom-unmapped-card' && i.severity === 'warning')).toBe(
        true
      );
    });
  });

  describe('ARCANA Knowledge Expansion v4.1 — Schema, Provenance & Coverage', () => {
    it('validates all 490 supplement records against v4.1 JSON Schema, canonical cardIds, sourceRefs, and locale hygiene', async () => {
      const [supplementData, baseInterpretations, cardsV4ById, pkg] = await Promise.all([
        loadSupplementV41(),
        loadBaseInterpretationsV4(),
        loadCardsV4ById(),
        loadKnowledgePackageV4(),
      ]);

      expect(MANIFEST_V4.packageVersion).toBe('4.2.0');
      expect(MANIFEST_V4.modules.some((m) => m.id === 'supplement_v4_1' && m.recordCount === 490)).toBe(
        true
      );
      expect(supplementData.meta.totalRecords).toBe(490);
      expect(supplementData.records).toHaveLength(490);

      const supplementSchema = rawSupplementSchema as unknown as JsonSchemaNode;
      const baseKeys = new Set(
        baseInterpretations.map((i) => `${i.cardId}::${i.traditionId}::${i.orientation}`)
      );
      const seenSupplementKeys = new Set<string>();
      const countsByKey: Record<string, number> = {};

      for (const record of rawSupplementJson.records) {
        const schemaCheck = validateAgainstSchema(record, supplementSchema, `record[${record.id}]`);
        expect(schemaCheck.errors).toEqual([]);
        expect(schemaCheck.valid).toBe(true);

        expect(cardsV4ById[record.cardId as keyof typeof cardsV4ById]).toBeDefined();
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
      expect(SOURCES).toHaveLength(17);
      expect(
        validateSourcesRegistryParity(SOURCES, rawSourcesRegistry.sources)
      ).toEqual([]);

      const removedDuplicateIds = [
        'src-golden-dawn-regardie',
        'src-jung-archetypes',
        'src-french-occult-levi-papus',
      ];
      for (const dupId of removedDuplicateIds) {
        expect(SOURCES_BY_ID[dupId]).toBeUndefined();
      }
      for (const claim of pkg.claims) {
        for (const dupId of removedDuplicateIds) {
          expect(claim.sourceRefs).not.toContain(dupId);
        }
      }
      for (const interp of pkg.interpretations) {
        for (const dupId of removedDuplicateIds) {
          expect(interp.provenance?.sourceRefs ?? []).not.toContain(dupId);
        }
        if (interp.contextProvenance) {
          for (const ctxProv of Object.values(interp.contextProvenance)) {
            for (const dupId of removedDuplicateIds) {
              expect(ctxProv?.sourceRefs ?? []).not.toContain(dupId);
            }
          }
        }
      }

      const regIds = new Set(rawSourcesRegistry.sources.map((s) => s.id));
      for (const src of SOURCES) {
        expect(regIds.has(src.id)).toBe(true);
      }

      for (const regSrc of rawSourcesRegistry.sources) {
        const runtimeSrc = SOURCES_BY_ID[regSrc.id];
        expect(runtimeSrc).toBeDefined();
        expect(regSrc.sourceType).toBe(runtimeSrc.sourceType);
        expect(regSrc.title.trim()).toBe(runtimeSrc.title.trim());
        expect(regSrc.author).toBe(runtimeSrc.author);
        expect(regSrc.date).toBe(String(runtimeSrc.year));
        if (regSrc.url) {
          expect(runtimeSrc.url).toBe(regSrc.url);
        } else {
          expect(runtimeSrc.url).toBeUndefined();
        }
      }

      const addedRegistryIds = [
        'src-marseille-converse',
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
            ...pkg.claims
              .filter((c) => c.sourceRefs.includes(id))
              .map((c) => c.traditionId),
            ...TRADITIONS.filter((t) => t.sourceRefs.includes(id)).map((t) => t.id),
          ])
        ).sort();
        expect([...((regEntry.traditions as string[]) ?? [])].sort()).toEqual(groundedTraditions);
      }
    });

    it('reaches exact v4.1 tradition coverage, Book T court correspondences, and honest Etteilla/Marseille/Jungian limits', async () => {
      // Golden Dawn reaches 78/78 full including Book T Court elemental attributions
      const [
        gdCov,
        gdKingWandsCorr,
        gdKingWandsInterp,
        etteillaFoolRev,
        etteillaEmpress,
        foFool,
        foMagician,
        foMinor,
        jungCov,
      ] = await Promise.all([
        getTraditionCoverage('golden_dawn'),
        getCorrespondences('minor_wands_14_king', 'golden_dawn'),
        getInterpretation({
          cardId: 'minor_wands_14_king',
          traditionId: 'golden_dawn',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'etteilla',
          orientation: 'reversed',
        }),
        getInterpretation({
          cardId: 'major_03_empress',
          traditionId: 'etteilla',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'french_occult',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_01_magician',
          traditionId: 'french_occult',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'minor_cups_02_two',
          traditionId: 'french_occult',
          orientation: 'upright',
        }),
        getTraditionCoverage('jungian_lens'),
      ]);

      expect(gdCov.fullCount).toBe(78);
      expect(gdCov.partialCount).toBe(0);
      expect(gdCov.missingCount).toBe(0);
      expect(gdCov.reversedFullCount).toBe(0);

      expect(gdKingWandsCorr.some((c) => c.kind === 'elemental')).toBe(true);
      expect(gdKingWandsInterp.status).toBe('full');

      // Etteilla preserves confirmed #78 + 15 Majors in review status and leaves Creation slots missing
      expect(etteillaFoolRev.status).toBe('full');
      expect(etteillaEmpress.status).toBe('missing');

      // French Occult covers 22 Majors (preserving v4.0 Fool and adding 21 v4.1 Majors separating Lévi & Papus), leaving Minors missing
      expect(foFool.status).toBe('full');
      expect(resolveText(foFool.interpretation?.meaning, 'en').text).toContain('Papus');

      expect(foMagician.status).toBe('full');
      expect(resolveText(foMagician.interpretation?.meaning, 'en').text).toContain('Lévi');
      expect(resolveText(foMagician.interpretation?.meaning, 'en').text).toContain('Papus');
      expect(foMinor.status).toBe('missing');

      // Jungian Lens covers all 78 cards upright & reversed strictly as partial reflective lens
      expect(jungCov.fullCount).toBe(0);
      expect(jungCov.partialCount).toBe(78);
      expect(jungCov.reversedFullCount).toBe(0);
      expect(jungCov.reversedPartialCount).toBe(78);
    });
  });

  describe('ARCANA Knowledge Package v4.2 — Encyclopedia Depth, Provenance & Adapter Coverage', () => {
    it('integrates exact v4.2 record counts across interpretations, symbolism, psychology, correspondences, and synthesis rules', async () => {
      const pkg = await loadKnowledgePackageV4();
      expect(pkg.interpretations).toHaveLength(700);
      expect(pkg.symbols).toHaveLength(416);
      expect(pkg.psychologyProfiles).toHaveLength(156);
      expect(pkg.correspondences).toHaveLength(501);
      expect(pkg.synthesisRules).toHaveLength(94);

      const contextProvenanceTotal = pkg.interpretations.reduce(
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

    it('preserves per-record provenance and contextProvenance granularity without flattening origins', async () => {
      const [supplementData, pkg, rwsFool, arcanaFool] = await Promise.all([
        loadSupplementV41(),
        loadKnowledgePackageV4(),
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'rws',
          orientation: 'upright',
        }),
        getInterpretation({
          cardId: 'major_00_fool',
          traditionId: 'arcana_editorial',
          orientation: 'upright',
        }),
      ]);

      const supplementKeys = new Set(
        supplementData.records.map((r) => `${r.cardId}::${r.traditionId}::${r.orientation}`)
      );
      const supplementInterps = pkg.interpretations.filter((i) =>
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
      const rwsGeneralProv = getInterpretationProvenance(rwsFool.interpretation, 'general');
      const rwsCareerProv = getInterpretationProvenance(rwsFool.interpretation, 'career');
      expect(rwsGeneralProv?.origin).toBe('primary_source');
      expect(rwsGeneralProv?.editorialStatus).toBe('approved');
      expect(rwsCareerProv?.origin).toBe('editorial_interpretation');
      expect(rwsCareerProv?.editorialStatus).toBe('review');

      const arcanaContexts = getAvailableContexts(arcanaFool.interpretation);
      expect(arcanaContexts).toHaveLength(12);
    });

    it('exposes accurate v4.2 deck mapping and deep coverage stats via knowledgeAdapter', async () => {
      expect(getDeckForTradition('arcana_editorial')).toBe('deck_arcana_rws');
      expect(getDeckForTradition('rws')).toBe('deck_rws_1909');
      expect(getDeckForTradition('marseille')).toBe('deck_marseille_conver');
      expect(getDeckForTradition('thoth')).toBe('deck_thoth_harris');
      expect(getDeckForTradition('golden_dawn')).toBeUndefined();

      const [thothCov, jungCov, frenchCov, marseilleCov] = await Promise.all([
        getTraditionCoverage('thoth'),
        getTraditionCoverage('jungian_lens'),
        getTraditionCoverage('french_occult'),
        getTraditionCoverage('marseille'),
      ]);

      expect(thothCov.correspondenceCount).toBe(162);
      expect(thothCov.thematicContextCount).toBe(312);
      expect(thothCov.symbolismCount).toBeGreaterThan(0);

      expect(jungCov.psychologyCount).toBe(78);
      expect(jungCov.thematicContextCount).toBe(624);

      expect(frenchCov.correspondenceCount).toBe(57);
      expect(frenchCov.thematicContextCount).toBe(88);

      expect(marseilleCov.correspondenceCount).toBe(0);
      expect(marseilleCov.thematicContextCount).toBe(88);
    });

    it('rejects records whose provenance.sourceRefs reference nonexistent sources', async () => {
      const ds = await cloneDataset();
      const target = ds.interpretations.find((i) => i.provenance)!;
      target.provenance = {
        ...target.provenance!,
        sourceRefs: ['src-nonexistent-404'],
      };
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('src-nonexistent-404'))).toBe(true);
    });

    it('rejects curated_combination rule missing provenance', async () => {
      const ds = await cloneDataset();
      const rule = ds.synthesisRules.find((r) => r.kind === 'curated_combination')!;
      delete rule.provenance;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes(rule.id) && e.includes('provenance'))).toBe(true);
    });

    it('rejects SynthesisRule referencing nonexistent card in AST has_pair / contains_card', async () => {
      const ds = await cloneDataset();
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

    it('rejects SynthesisRule with empty or nonexistent applicableTraditions / applicableContexts', async () => {
      const ds = await cloneDataset();
      const rule = ds.synthesisRules[0];
      rule.applicableTraditions = [];
      rule.applicableContexts = ['nonexistent_context' as typeof rule.applicableContexts extends infer _ ? never : never];
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('applicableTraditions'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('nonexistent_context'))).toBe(true);
    });

    it('rejects orphan or rejected contextProvenance on Interpretation', async () => {
      const ds = await cloneDataset();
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

    it('rejects Deck or SymbolElement with nonexistent traditionId', async () => {
      const ds = await cloneDataset();
      ds.decks[0].traditionId = 'unknown_tradition' as typeof ds.decks[0]['traditionId'];
      ds.symbols[0].traditionId = 'unknown_symbol_tradition' as NonNullable<typeof ds.symbols[0]['traditionId']>;
      const rep = validateKnowledgePackageIntegrity(ds);
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('unknown_tradition'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('unknown_symbol_tradition'))).toBe(true);
    });

    it('rejects source registry parity mismatch on id, URL, sourceType, title, author, and year', async () => {
      const ds = await cloneDataset();
      const rep = validateKnowledgePackageIntegrity(ds, {
        registrySources: rawSourcesRegistry.sources
          .filter((s) => s.id !== 'src-arcana-editorial-v4')
          .map((s) => {
            if (s.id === 'src-waite-1910') return { ...s, url: 'https://example.org/drift' };
            if (s.id === 'src-dummett-1981') return { ...s, url: undefined };
            if (s.id === 'src-marseille-converse') return { ...s, url: 'https://example.org/invented' };
            if (s.id === 'src-book-t-1912') return { ...s, sourceType: 'primary_source' };
            if (s.id === 'src-crowley-thoth-1944') return { ...s, title: 'Different Title' };
            if (s.id === 'src-etteilla-1783') return { ...s, author: 'Different Author' };
            if (s.id === 'src-jung-1959') return { ...s, date: '1959 English edition' };
            return s;
          }),
      });
      expect(rep.valid).toBe(false);
      expect(rep.errors.some((e) => e.includes('src-arcana-editorial-v4'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('src-waite-1910') && e.includes('URL mismatch'))).toBe(true);
      expect(rep.errors.some((e) => e.includes('src-dummett-1981') && e.includes('URL mismatch'))).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-marseille-converse') && e.includes('URL mismatch'))
      ).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-book-t-1912') && e.includes('sourceType mismatch'))
      ).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-crowley-thoth-1944') && e.includes('title mismatch'))
      ).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-etteilla-1783') && e.includes('author mismatch'))
      ).toBe(true);
      expect(
        rep.errors.some((e) => e.includes('src-jung-1959') && e.includes('year mismatch'))
      ).toBe(true);
    });
  });
});



