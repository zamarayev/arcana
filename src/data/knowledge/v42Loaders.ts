import type {
  CardIdV4,
  Correspondence,
  EditorialStatusV42,
  Interpretation,
  InterpretationContextKey,
  PsychologyProfile,
  RecordProvenanceV42,
  SymbolCategory,
  SymbolElement,
  SymbolScope,
  SynthesisInteractionType,
  SynthesisRule,
  TarotCardV4,
  TraditionId,
  TranslationStatus,
} from '../../domain/types/knowledge';
import { createAsyncCache } from './asyncCache';
import { loadCardsV4ById } from './cardsV4';
import { makeLocalizedV4 } from './localization';
import { TRADITIONS_BY_ID } from './traditionsAndDecks';

export interface V42LocalizedText {
  ru: string;
  uk: string;
  en: string;
}

export interface V42ThematicRecord {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  context: InterpretationContextKey;
  orientation: 'upright' | 'reversed' | 'not_applicable';
  content: V42LocalizedText;
  provenance: RecordProvenanceV42;
}

export interface V42VisualSymbolRecord {
  id: string;
  cardId: CardIdV4;
  traditionId?: TraditionId;
  deckId?: string;
  category: SymbolCategory;
  scope: SymbolScope;
  visualObservation: V42LocalizedText;
  interpretation: V42LocalizedText;
  provenance: RecordProvenanceV42;
}

export interface V42PsychologyRecord {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  archetypes: V42LocalizedText[];
  innerConflicts: V42LocalizedText;
  motivation: V42LocalizedText;
  fears: V42LocalizedText;
  needs: V42LocalizedText;
  defenseStrategies: V42LocalizedText;
  shadow: V42LocalizedText;
  resources: V42LocalizedText;
  development: V42LocalizedText;
  reflectionQuestions: V42LocalizedText[];
  epistemicNote: V42LocalizedText;
  provenance: RecordProvenanceV42;
}

export interface V42CorrespondenceRecord {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  kind: Correspondence['kind'];
  value: Record<string, unknown>;
  notes?: V42LocalizedText;
  provenance: RecordProvenanceV42;
}

export interface V42CombinationRecord {
  id: string;
  cardA: CardIdV4;
  cardB: CardIdV4;
  traditionIds: TraditionId[];
  interactionType: SynthesisInteractionType;
  contexts: InterpretationContextKey[];
  interpretation: V42LocalizedText;
  provenance: RecordProvenanceV42;
}

export interface V42ModuleStats {
  thematicInterpretations: number;
  visualSymbolism: number;
  psychologyProfiles: number;
  traditionCorrespondences: number;
  cardCombinations: number;
  totalRecords: number;
}

interface V42PackageContainer<T> {
  packageVersion: string;
  moduleId: string;
  records: T[];
}

const thematicCache = createAsyncCache<V42ThematicRecord[]>(async () => {
  const mod = await import('../../../public/assets/aistudio/thematic_interpretations_7c12996e.json');
  return ((mod.default ?? mod) as unknown as V42PackageContainer<V42ThematicRecord>).records;
});

const symbolCache = createAsyncCache<V42VisualSymbolRecord[]>(async () => {
  const mod = await import('../../../public/assets/aistudio/visual_symbolism_365cbf43.json');
  return ((mod.default ?? mod) as unknown as V42PackageContainer<V42VisualSymbolRecord>).records;
});

const psychologyCache = createAsyncCache<V42PsychologyRecord[]>(async () => {
  const mod = await import('../../../public/assets/aistudio/psychology_profiles_01325e62.json');
  return ((mod.default ?? mod) as unknown as V42PackageContainer<V42PsychologyRecord>).records;
});

const correspondenceCache = createAsyncCache<V42CorrespondenceRecord[]>(async () => {
  const mod = await import('../../../public/assets/aistudio/tradition_correspondences_19e65d7c.json');
  return ((mod.default ?? mod) as unknown as V42PackageContainer<V42CorrespondenceRecord>).records;
});

const combinationCache = createAsyncCache<V42CombinationRecord[]>(async () => {
  const mod = await import('../../../public/assets/aistudio/card_combinations_bbc30f8f.json');
  return ((mod.default ?? mod) as unknown as V42PackageContainer<V42CombinationRecord>).records;
});

export function loadV42ThematicRecords(): Promise<V42ThematicRecord[]> {
  return thematicCache.load();
}

export function loadV42SymbolRecords(): Promise<V42VisualSymbolRecord[]> {
  return symbolCache.load();
}

export function loadV42PsychologyRecords(): Promise<V42PsychologyRecord[]> {
  return psychologyCache.load();
}

export function loadV42CorrespondenceRecords(): Promise<V42CorrespondenceRecord[]> {
  return correspondenceCache.load();
}

export function loadV42CombinationRecords(): Promise<V42CombinationRecord[]> {
  return combinationCache.load();
}

export async function loadV42ModuleStats(): Promise<V42ModuleStats> {
  const [thematic, symbol, psychology, correspondence, combination] = await Promise.all([
    loadV42ThematicRecords(),
    loadV42SymbolRecords(),
    loadV42PsychologyRecords(),
    loadV42CorrespondenceRecords(),
    loadV42CombinationRecords(),
  ]);

  return {
    thematicInterpretations: thematic.length,
    visualSymbolism: symbol.length,
    psychologyProfiles: psychology.length,
    traditionCorrespondences: correspondence.length,
    cardCombinations: combination.length,
    totalRecords:
      thematic.length +
      symbol.length +
      psychology.length +
      correspondence.length +
      combination.length,
  };
}

const CLAIM_REFS_BY_TRADITION: Record<TraditionId, string[]> = {
  arcana_editorial: ['claim-editorial-core'],
  rws: ['claim-rws-symbolism'],
  golden_dawn: ['claim-gd-correspondences', 'claim-gd-book-t-supplement'],
  thoth: ['claim-thoth-tzaddi-swap'],
  marseille: ['claim-marseille-pip'],
  etteilla: ['claim-etteilla-lineage'],
  french_occult: ['claim-french-occult-lineage'],
  jungian_lens: ['claim-jungian-lens-disclaimer'],
};

function toTranslationStatus(status: EditorialStatusV42): TranslationStatus {
  if (status === 'approved') return 'approved';
  if (status === 'review') return 'review';
  return 'draft';
}

function localizedFromV42(text: V42LocalizedText, editorialStatus: EditorialStatusV42) {
  const status = toTranslationStatus(editorialStatus);
  return makeLocalizedV4(text, {
    statuses: { ru: status, uk: status, en: status },
  });
}

function cloneProvenance(prov: RecordProvenanceV42): RecordProvenanceV42 {
  return {
    sourceRefs: [...prov.sourceRefs],
    origin: prov.origin,
    confidence: prov.confidence,
    editorialStatus: prov.editorialStatus,
    ...(prov.pageOrSection ? { pageOrSection: prov.pageOrSection } : {}),
  };
}

function resolveClaimRefs(traditionId?: TraditionId, traditionIds?: TraditionId[]): string[] {
  const collected = new Set<string>();
  if (traditionId) {
    for (const ref of CLAIM_REFS_BY_TRADITION[traditionId] ?? ['claim-editorial-core']) {
      collected.add(ref);
    }
  }
  if (traditionIds) {
    for (const tid of traditionIds) {
      for (const ref of CLAIM_REFS_BY_TRADITION[tid] ?? []) {
        collected.add(ref);
      }
    }
  }
  if (collected.size === 0) {
    collected.add('claim-editorial-core');
  }
  return Array.from(collected);
}

/**
 * Merges all v4.2 thematic context records onto base v4.1 interpretations.
 * Handles `orientation: 'not_applicable'` cleanly by attaching to the upright entry
 * strictly when `tradition.supportsReversed === false`.
 */
export async function mergeV42ThematicInterpretations(
  baseInterpretations: Interpretation[]
): Promise<Interpretation[]> {
  const [thematicRecords, cardsById] = await Promise.all([
    loadV42ThematicRecords(),
    loadCardsV4ById(),
  ]);

  const cloned = baseInterpretations.map((entry) => ({
    ...entry,
    contexts: { ...entry.contexts },
    contextProvenance: entry.contextProvenance ? { ...entry.contextProvenance } : {},
  }));

  const lookup = new Map<string, Interpretation>();
  for (const interp of cloned) {
    lookup.set(`${interp.cardId}::${interp.traditionId}::${interp.orientation}`, interp);
  }

  for (const rec of thematicRecords) {
    if (rec.provenance.editorialStatus === 'rejected') continue;
    const tradition = TRADITIONS_BY_ID[rec.traditionId];
    if (!tradition || !cardsById[rec.cardId]) continue;

    if (rec.orientation === 'reversed' && !tradition.supportsReversed) {
      continue;
    }

    const targetOrientation: 'upright' | 'reversed' =
      rec.orientation === 'not_applicable' ? 'upright' : rec.orientation;

    const target = lookup.get(`${rec.cardId}::${rec.traditionId}::${targetOrientation}`);
    if (!target) continue;

    target.contexts[rec.context] = localizedFromV42(
      rec.content,
      rec.provenance.editorialStatus
    );
    if (!target.contextProvenance) {
      target.contextProvenance = {};
    }
    target.contextProvenance[rec.context] = cloneProvenance(rec.provenance);
  }

  return cloned;
}

/**
 * Merges v4.2 detailed iconography / visual symbolism records alongside base v4.0 entries.
 */
export async function buildV42SymbolElements(
  baseSymbols: SymbolElement[]
): Promise<SymbolElement[]> {
  const [symbolRecords, cardsById] = await Promise.all([
    loadV42SymbolRecords(),
    loadCardsV4ById(),
  ]);
  const result: SymbolElement[] = [...baseSymbols];
  const seenIds = new Set(baseSymbols.map((s) => s.id));

  for (const rec of symbolRecords) {
    if (rec.provenance.editorialStatus === 'rejected') continue;
    if (!cardsById[rec.cardId]) continue;
    if (seenIds.has(rec.id)) continue;
    seenIds.add(rec.id);

    const status = rec.provenance.editorialStatus;
    const common = {
      id: rec.id,
      cardId: rec.cardId,
      category: rec.category,
      visualObservation: localizedFromV42(rec.visualObservation, status),
      interpretation: localizedFromV42(rec.interpretation, status),
      ...(rec.traditionId ? { traditionId: rec.traditionId } : {}),
      claimRefs: resolveClaimRefs(rec.traditionId),
      provenance: cloneProvenance(rec.provenance),
      editorialStatus: status,
    };

    if (rec.scope === 'deck_specific') {
      if (!rec.deckId) continue;
      result.push({
        ...common,
        scope: 'deck_specific',
        deckId: rec.deckId,
      });
    } else {
      result.push({
        ...common,
        scope: rec.scope,
        ...(rec.deckId ? { deckId: rec.deckId } : {}),
      });
    }
  }

  return result;
}

/**
 * Replaces shallow v4.0 arcana_editorial profiles with enriched v4.2 profiles
 * and merges all 56 v4.2 jungian_lens Minor Arcana profiles to cover 78/78 cards.
 */
export async function buildV42PsychologyProfiles(
  baseProfiles: PsychologyProfile[]
): Promise<PsychologyProfile[]> {
  const [psychologyRecords, cardsById] = await Promise.all([
    loadV42PsychologyRecords(),
    loadCardsV4ById(),
  ]);
  const v42ByCompositeKey = new Map<string, PsychologyProfile>();

  for (const rec of psychologyRecords) {
    if (rec.provenance.editorialStatus === 'rejected') continue;
    if (!cardsById[rec.cardId] || !TRADITIONS_BY_ID[rec.traditionId]) continue;

    const status = rec.provenance.editorialStatus;
    const profile: PsychologyProfile = {
      id: rec.id,
      cardId: rec.cardId,
      traditionId: rec.traditionId,
      archetypes: rec.archetypes.map((a) => localizedFromV42(a, status)),
      innerConflicts: localizedFromV42(rec.innerConflicts, status),
      motivation: localizedFromV42(rec.motivation, status),
      fears: localizedFromV42(rec.fears, status),
      needs: localizedFromV42(rec.needs, status),
      defenseStrategies: localizedFromV42(rec.defenseStrategies, status),
      shadow: localizedFromV42(rec.shadow, status),
      resources: localizedFromV42(rec.resources, status),
      development: localizedFromV42(rec.development, status),
      reflectionQuestions: rec.reflectionQuestions.map((q) => localizedFromV42(q, status)),
      epistemicNote: localizedFromV42(rec.epistemicNote, status),
      claimRefs: resolveClaimRefs(rec.traditionId),
      provenance: cloneProvenance(rec.provenance),
      editorialStatus: status,
    };

    v42ByCompositeKey.set(`${rec.cardId}::${rec.traditionId}`, profile);
  }

  const merged: PsychologyProfile[] = [];
  const addedKeys = new Set<string>();

  for (const base of baseProfiles) {
    const key = `${base.cardId}::${base.traditionId}`;
    const replacement = v42ByCompositeKey.get(key);
    if (replacement) {
      merged.push(replacement);
    } else {
      merged.push(base);
    }
    addedKeys.add(key);
  }

  for (const [key, profile] of v42ByCompositeKey.entries()) {
    if (!addedKeys.has(key)) {
      merged.push(profile);
      addedKeys.add(key);
    }
  }

  return merged;
}

function flattenCorrespondenceRecord(
  rec: V42CorrespondenceRecord,
  cardsById: Record<string, TarotCardV4>
): Correspondence | undefined {
  if (rec.provenance.editorialStatus === 'rejected') return undefined;
  if (!cardsById[rec.cardId] || !TRADITIONS_BY_ID[rec.traditionId]) return undefined;

  const status = rec.provenance.editorialStatus;
  const base = {
    id: rec.id,
    cardId: rec.cardId,
    traditionId: rec.traditionId,
    ...(rec.notes ? { notes: localizedFromV42(rec.notes, status) } : {}),
    claimRefs: resolveClaimRefs(rec.traditionId),
    provenance: cloneProvenance(rec.provenance),
    editorialStatus: status,
  };

  const v = rec.value;
  switch (rec.kind) {
    case 'hebrew_letter': {
      const letterName = typeof v.letterName === 'string' ? v.letterName : '';
      const hebrewChar = typeof v.hebrewChar === 'string' ? v.hebrewChar : '';
      const gematria = typeof v.gematria === 'number' ? v.gematria : undefined;
      if (!letterName || !hebrewChar) return undefined;
      return {
        ...base,
        kind: 'hebrew_letter',
        letterName,
        hebrewChar,
        ...(gematria !== undefined ? { gematria } : {}),
      };
    }
    case 'tree_of_life_path': {
      const pathNumber = typeof v.pathNumber === 'number' ? v.pathNumber : NaN;
      const fromSephirah = typeof v.fromSephirah === 'string' ? v.fromSephirah : '';
      const toSephirah = typeof v.toSephirah === 'string' ? v.toSephirah : '';
      const label = typeof v.label === 'string' ? v.label : '';
      if (!Number.isInteger(pathNumber) || !fromSephirah || !toSephirah || !label) return undefined;
      return {
        ...base,
        kind: 'tree_of_life_path',
        pathNumber,
        fromSephirah,
        toSephirah,
        label,
      };
    }
    case 'sephirah': {
      const sephirahNumber = typeof v.sephirahNumber === 'number' ? v.sephirahNumber : NaN;
      const sephirahName = typeof v.sephirahName === 'string' ? v.sephirahName : '';
      if (!Number.isInteger(sephirahNumber) || !sephirahName) return undefined;
      return {
        ...base,
        kind: 'sephirah',
        sephirahNumber,
        sephirahName,
      };
    }
    case 'astrological_decan': {
      const sign = typeof v.sign === 'string' ? v.sign : '';
      const decanIndex = v.decanIndex as 1 | 2 | 3;
      const rulerPlanet = typeof v.rulerPlanet === 'string' ? v.rulerPlanet : '';
      const degreeRange = typeof v.degreeRange === 'string' ? v.degreeRange : '';
      if (!sign || ![1, 2, 3].includes(decanIndex) || !rulerPlanet || !degreeRange) return undefined;
      return {
        ...base,
        kind: 'astrological_decan',
        sign,
        decanIndex,
        rulerPlanet,
        degreeRange,
      };
    }
    case 'planetary': {
      const planet = typeof v.planet === 'string' ? v.planet : '';
      if (!planet) return undefined;
      return { ...base, kind: 'planetary', planet };
    }
    case 'zodiac': {
      const sign = typeof v.sign === 'string' ? v.sign : '';
      if (!sign) return undefined;
      return { ...base, kind: 'zodiac', sign };
    }
    case 'elemental': {
      const element = v.element as 'fire' | 'water' | 'air' | 'earth';
      if (!['fire', 'water', 'air', 'earth'].includes(element)) return undefined;
      return { ...base, kind: 'elemental', element };
    }
    case 'numerological': {
      const numberValue = typeof v.numberValue === 'number' ? v.numberValue : NaN;
      const reductionValue = typeof v.reductionValue === 'number' ? v.reductionValue : NaN;
      if (!Number.isInteger(numberValue) || !Number.isInteger(reductionValue)) return undefined;
      return { ...base, kind: 'numerological', numberValue, reductionValue };
    }
    default:
      return undefined;
  }
}

/**
 * Converts and appends all v4.2 school correspondences while preserving v4.1 records without duplication.
 */
export async function buildV42Correspondences(
  baseCorrespondences: Correspondence[]
): Promise<Correspondence[]> {
  const [correspondenceRecords, cardsById] = await Promise.all([
    loadV42CorrespondenceRecords(),
    loadCardsV4ById(),
  ]);
  const result: Correspondence[] = [...baseCorrespondences];
  const seenIds = new Set(baseCorrespondences.map((c) => c.id));
  const seenTuples = new Set(
    baseCorrespondences.map((c) => `${c.cardId}::${c.traditionId}::${c.kind}`)
  );

  for (const rec of correspondenceRecords) {
    if (seenIds.has(rec.id)) continue;
    const tupleKey = `${rec.cardId}::${rec.traditionId}::${rec.kind}`;
    if (seenTuples.has(tupleKey)) continue;

    const flattened = flattenCorrespondenceRecord(rec, cardsById);
    if (!flattened) continue;

    seenIds.add(rec.id);
    seenTuples.add(tupleKey);
    result.push(flattened);
  }

  return result;
}

export const LEGACY_COMBO_EN_TRANSLATIONS: Record<
  string,
  { theme: string; explanation: string }
> = {
  'rule-combo-1': {
    theme: 'Bold Start with Full Resources',
    explanation:
      'An ideal moment to launch something from scratch: The Fool’s spontaneity is backed by The Magician’s skill and directed will.',
  },
  'rule-combo-2': {
    theme: 'Reckless Risk',
    explanation:
      'An uncalculated leap or naivety triggers a sudden collapse of fragile plans. Maximum caution and grounding are essential.',
  },
  'rule-combo-3': {
    theme: 'Hidden Secrets and Illusions',
    explanation:
      'Important facts remain out of view; self-deception or behind-the-scenes dynamics are possible. Verify intuition against clear facts.',
  },
  'rule-combo-4': {
    theme: 'Union of Creation and Structure',
    explanation:
      'Strong partnership in life or business uniting nurturing creativity with clear leadership, boundaries, and durable order.',
  },
  'rule-combo-5': {
    theme: 'Mutual Love and Deep Union',
    explanation:
      'One of the clearest signatures of sincere reciprocity, commitment, harmony, and heartfelt partnership.',
  },
  'rule-combo-6': {
    theme: 'Magnetic Desire and Codependency',
    explanation:
      'Intense attraction carries a heightened risk of entanglement, temptation, or losing personal boundaries.',
  },
  'rule-combo-7': {
    theme: 'Rapid Breakthrough',
    explanation:
      'Events accelerate sharply—bringing decisive travel, relocation, or a timely upward shift in career momentum.',
  },
  'rule-combo-8': {
    theme: 'Radical Reset',
    explanation:
      'An outdated structure clears away completely. Resisting inevitable change stalls recovery; a genuinely new chapter begins.',
  },
  'rule-combo-9': {
    theme: 'Healing After Crisis',
    explanation:
      'A painful transition draws to a close, opening a season of quiet renewal, hope, and restored inner light.',
  },
  'rule-combo-10': {
    theme: 'Clearing Storm',
    explanation:
      'Disruption sweeps away only what was false or unsustainable, bringing immediate clarity, liberation, and renewed joy.',
  },
  'rule-combo-11': {
    theme: 'Hidden Deception or Evasion',
    explanation:
      'A direct caution against double-dealing, hidden agendas in agreements, or insincerity from someone involved.',
  },
  'rule-combo-12': {
    theme: 'Complete Triumph and Fulfillment',
    explanation:
      'Peak vitality, harmony, recognition, and the rewarding completion of a major life cycle.',
  },
  'rule-combo-13': {
    theme: 'Lasting Material Prosperity',
    explanation:
      'Substantial financial growth, real-asset acquisition, inheritance, or building durable long-term family stability.',
  },
  'rule-combo-14': {
    theme: 'Path to Shared Domestic Joy',
    explanation:
      'Mutual affection matures into lasting commitment, emotional safety, and shared household harmony.',
  },
  'rule-combo-15': {
    theme: 'Final Painful Closure',
    explanation:
      'A sharp rupture or betrayal hurts deeply yet draws an unmistakable line under an exhausted chapter.',
  },
  'rule-combo-16': {
    theme: 'Lightning-Fast Momentum',
    explanation:
      'A fresh idea accelerates at top speed—urgent messages, rapid developments, and decisive forward motion.',
  },
};

export const V42_DYNAMIC_SYNTHESIS_RULES: SynthesisRule[] = [
  {
    id: 'rule-court-presence',
    kind: 'dynamic_rule',
    interactionType: 'complement',
    priority: 77,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'courtCount', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Высокое присутствие Придворных карт (роль людей и стиля поведения)',
      uk: 'Висока присутність Придворних карт (роль людей і стилю поведінки)',
      en: 'Strong Court Presence (Interpersonal & Behavioral Styles)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Несколько Придворных карт смещают фокус на живых участников ситуации, распределение ролей и ваш собственный стиль лидерства или взаимодействия.',
      uk: 'Кілька Придворних карт зміщують фокус на реальних учасників ситуації, розподіл ролей і ваш власний стиль взаємодії.',
      en: 'Multiple Court cards highlight key personalities, social roles, or distinct behavioral modes shaping the outcome.',
    }),
    advice: makeLocalizedV4({
      ru: 'Определите, какая роль в этом раскладе относится к вам, а какая описывает позицию или ожидания другого человека.',
      uk: 'Визначте, яка роль у цьому розкладі стосується вас, а яка описує позицію або очікування іншої людини.',
      en: 'Clarify which behavioral mode is yours to embody and which belongs to someone else in the situation.',
    }),
    claimRefs: ['claim-numerology-editorial'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Court Presence',
    },
    editorialStatus: 'approved',
  },
  {
    id: 'rule-suit-concentration',
    kind: 'dynamic_rule',
    interactionType: 'reinforcement',
    priority: 82,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'eq', field: 'suitsPresentCount', value: 1 },
        { op: 'gte', field: 'minorCount', value: 3 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Концентрация одной масти (глубокое погружение в одну сферу)',
      uk: 'Концентрація однієї масті (глибоке занурення в одну сферу)',
      en: 'Single-Suit Concentration (Intense Domain Focus)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Все Младшие Арканы принадлежат одной масти: почти вся энергия вопроса сосредоточена в одном измерении жизни (воля, чувства, ум или материя).',
      uk: 'Усі Молодші Аркани належать до однієї масті: майже вся енергія питання зосереджена в одному вимірі життя.',
      en: 'All Minor cards share one suit, concentrating momentum tightly inside a single arena—drive, emotion, intellect, or material work.',
    }),
    advice: makeLocalizedV4({
      ru: 'Решайте задачу инструментами именно этой масти, но не забывайте поддерживать базовый баланс в остальных областях.',
      uk: 'Вирішуйте завдання інструментами саме цієї масті, але не забувайте підтримувати базовий баланс в інших сферах.',
      en: 'Engage the dominant suit deliberately while protecting balance in neglected life areas.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Suit Concentration',
    },
    editorialStatus: 'approved',
  },
  {
    id: 'rule-air-earth-polarity',
    kind: 'dynamic_rule',
    interactionType: 'cause_effect',
    priority: 73,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'airCount', value: 1 },
        { op: 'gte', field: 'earthCount', value: 1 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Связка Воздух + Земля (план переходит в расчёт и форму)',
      uk: 'Зв’язка Повітря + Земля (план переходить у розрахунок і форму)',
      en: 'Air & Earth Polarity (Strategy Meets Execution)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Ясный анализ и договорённости (Воздух) встречаются с проверкой бюджетом, сроками и практической отдачей (Земля).',
      uk: 'Ясний аналіз і домовленості (Повітря) зустрічаються з перевіркою бюджетом, термінами та практичною віддачею (Земля).',
      en: 'Clear analysis and agreements (Air) meet tangible verification through budgets, timelines, and steady execution (Earth).',
    }),
    advice: makeLocalizedV4({
      ru: 'Подкрепите идеи конкретными цифрами, списком шагов и проверяемыми сроками.',
      uk: 'Підкріпіть ідеї конкретними цифрами, списком кроків і перевірними термінами.',
      en: 'Back concepts with measurable figures, concrete milestones, and realistic timelines.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Air + Earth',
    },
    editorialStatus: 'approved',
  },
  {
    id: 'rule-fire-air-synergy',
    kind: 'dynamic_rule',
    interactionType: 'reinforcement',
    priority: 74,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'fireCount', value: 1 },
        { op: 'gte', field: 'airCount', value: 1 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Союз Огня и Воздуха (вдохновение и ясная стратегия)',
      uk: 'Союз Вогню та Повітря (натхнення і ясна стратегія)',
      en: 'Fire & Air Synergy (Spark Meets Clarity)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Смелый импульс (Огонь) разгорается от острой мысли, слов и идей (Воздух) — быстрая генерация решений и переговоров.',
      uk: 'Сміливий імпульс (Вогонь) розгорається від гострої думки, слів та ідей (Повітря) — швидка генерація рішень і переговорів.',
      en: 'Bold initiative (Fire) catches speed from sharp thought and articulation (Air), accelerating pitches, debates, and launches.',
    }),
    advice: makeLocalizedV4({
      ru: 'Используйте подъём для смелого заявления или запуска, но закрепите хотя бы один реальный результат.',
      uk: 'Використайте підйом для сміливого кроку чи запуску, але закріпіть хоча б один реальний результат.',
      en: 'Use this brisk synergy to launch or speak clearly, then lock in one tangible milestone.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Fire + Air',
    },
    editorialStatus: 'approved',
  },
  {
    id: 'rule-water-earth-balance',
    kind: 'dynamic_rule',
    interactionType: 'compensation',
    priority: 74,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'waterCount', value: 1 },
        { op: 'gte', field: 'earthCount', value: 1 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Опора Воды и Земли (доверие в чувствах и быту)',
      uk: 'Опора Води і Землі (довіра в почуттях і побуті)',
      en: 'Water & Earth Nourishment (Care in Tangible Form)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Эмоциональная теплота и эмпатия (Вода) находят надёжную оболочку в заботе, доме и постоянстве (Земля).',
      uk: 'Емоційна теплота й емпатія (Вода) знаходять надійну оболонку в турботі, домі й сталості (Земля).',
      en: 'Emotional warmth and empathy (Water) take root in steady care, reliability, and shared practical life (Earth).',
    }),
    advice: makeLocalizedV4({
      ru: 'Выражайте поддержку и близость через регулярные, осязаемые поступки и заботу о ресурсе.',
      uk: 'Виявляйте підтримку та близькість через регулярні, відчутні вчинки й турботу про ресурс.',
      en: 'Express care through consistent, practical gestures and steady stewardship of energy.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Water + Earth',
    },
    editorialStatus: 'approved',
  },
  {
    id: 'rule-four-elements-wholeness',
    kind: 'dynamic_rule',
    interactionType: 'complement',
    priority: 88,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'eq', field: 'missingElementCount', value: 0 },
        { op: 'gte', field: 'cardCount', value: 4 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Полная палитра четырёх стихий (целостность расклада)',
      uk: 'Повна палітра чотирьох стихій (цілісність розкладу)',
      en: 'Full Four-Element Wholeness',
    }),
    explanation: makeLocalizedV4({
      ru: 'В раскладе представлены Огонь, Вода, Воздух и Земля — ситуация задействует волю, чувства, понимание и материальную опору одновременно.',
      uk: 'У розкладі представлені Вогонь, Вода, Повітря й Земля — ситуація залучає волю, почуття, розуміння й матеріальну опору одночасно.',
      en: 'Fire, Water, Air, and Earth all appear together—engaging initiative, emotion, clarity, and practical grounding in one complete picture.',
    }),
    advice: makeLocalizedV4({
      ru: 'Удерживайте целостный баланс: не жертвуйте ни чувствами ради расчёта, ни действием ради бесконечных раздумий.',
      uk: 'Утримуйте цілісний баланс: не жертвуйте ані почуттями заради розрахунку, ані дією заради нескінченних роздумів.',
      en: 'Honor all four dimensions at once without sacrificing feeling, clarity, action, or grounding.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
    provenance: {
      sourceRefs: ['src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA v4.2 AST Dynamic Rules — Four-Element Wholeness',
    },
    editorialStatus: 'approved',
  },
];

function formatComboTheme(
  rec: V42CombinationRecord,
  cardsById: Record<string, TarotCardV4>
): V42LocalizedText {
  const cardA = cardsById[rec.cardA];
  const cardB = cardsById[rec.cardB];
  const aRu = cardA?.name.translations.ru?.text ?? rec.cardA;
  const bRu = cardB?.name.translations.ru?.text ?? rec.cardB;
  const aUk = cardA?.name.translations.uk?.text ?? rec.cardA;
  const bUk = cardB?.name.translations.uk?.text ?? rec.cardB;
  const aEn = cardA?.name.translations.en?.text ?? rec.cardA;
  const bEn = cardB?.name.translations.en?.text ?? rec.cardB;

  return {
    ru: `${aRu} + ${bRu}`,
    uk: `${aUk} + ${bUk}`,
    en: `${aEn} + ${bEn}`,
  };
}

function buildComboAdvice(rec: V42CombinationRecord): V42LocalizedText {
  const validTraditions = rec.traditionIds.filter((tid) => Boolean(TRADITIONS_BY_ID[tid]));
  const ids = validTraditions.length > 0 ? validTraditions : (['arcana_editorial'] as TraditionId[]);
  const tradRu = ids.map((id) => TRADITIONS_BY_ID[id]?.name.translations.ru?.text ?? id).join(', ');
  const tradUk = ids.map((id) => TRADITIONS_BY_ID[id]?.name.translations.uk?.text ?? id).join(', ');
  const tradEn = ids.map((id) => TRADITIONS_BY_ID[id]?.name.translations.en?.text ?? id).join(', ');

  if (ids.length === 1) {
    return {
      ru: `Считывайте эту связку как единый смысловой узел (традиция: ${tradRu}).`,
      uk: `Зчитуйте цю зв’язку як єдиний смисловий вузол (традиція: ${tradUk}).`,
      en: `Read this pair as an integrated focal point (tradition: ${tradEn}).`,
    };
  }

  return {
    ru: `Считывайте эту связку как единый смысловой узел (применимые традиции: ${tradRu}).`,
    uk: `Зчитуйте цю зв’язку як єдиний смисловий вузол (застосовні традиції: ${tradUk}).`,
    en: `Read this pair as an integrated focal point (applicable traditions: ${tradEn}).`,
  };
}

/**
 * Enriches legacy 16 combinations with genuine EN translations & provenance,
 * appends the 60 curated v4.2 combinations and the 6 new dynamic AST rules.
 */
export async function buildV42SynthesisRules(
  baseRules: SynthesisRule[]
): Promise<SynthesisRule[]> {
  const [combinationRecords, cardsById] = await Promise.all([
    loadV42CombinationRecords(),
    loadCardsV4ById(),
  ]);

  const enrichedBase = baseRules.map((rule): SynthesisRule => {
    const legacyEn = LEGACY_COMBO_EN_TRANSLATIONS[rule.id];
    if (!legacyEn) return rule;
    return {
      ...rule,
      theme: makeLocalizedV4(
        {
          ru: rule.theme.translations.ru?.text ?? rule.theme.originalText,
          uk: rule.theme.translations.uk?.text,
          en: legacyEn.theme,
        },
        { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }
      ),
      explanation: makeLocalizedV4(
        {
          ru: rule.explanation.translations.ru?.text ?? rule.explanation.originalText,
          uk: rule.explanation.translations.uk?.text,
          en: legacyEn.explanation,
        },
        { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }
      ),
      provenance: {
        sourceRefs: ['src-arcana-library-v1', 'src-arcana-editorial-v4'],
        origin: 'editorial_interpretation',
        confidence: 'high',
        editorialStatus: 'approved',
        pageOrSection: 'tarot-library-arcana.json — keyCombinations',
      },
      editorialStatus: 'approved',
    };
  });

  const existingIds = new Set(enrichedBase.map((r) => r.id));
  const v42Curated: SynthesisRule[] = [];

  for (const rec of combinationRecords) {
    if (rec.provenance.editorialStatus === 'rejected') continue;
    if (existingIds.has(rec.id)) continue;
    if (!cardsById[rec.cardA] || !cardsById[rec.cardB]) continue;
    existingIds.add(rec.id);

    const validTraditions = rec.traditionIds.filter((tid) => Boolean(TRADITIONS_BY_ID[tid]));
    if (validTraditions.length === 0) continue;

    const status = rec.provenance.editorialStatus;
    v42Curated.push({
      id: rec.id,
      kind: 'curated_combination',
      interactionType: rec.interactionType,
      priority: 96,
      applicableTraditions: [...validTraditions],
      applicableContexts: rec.contexts.length > 0 ? [...rec.contexts] : 'all',
      condition: {
        op: 'has_pair',
        cardA: rec.cardA,
        cardB: rec.cardB,
      },
      theme: localizedFromV42(formatComboTheme(rec, cardsById), status),
      explanation: localizedFromV42(rec.interpretation, status),
      advice: localizedFromV42(buildComboAdvice(rec), status),
      claimRefs: resolveClaimRefs(undefined, rec.traditionIds),
      provenance: cloneProvenance(rec.provenance),
      editorialStatus: status,
    });
  }

  const newDynamic = V42_DYNAMIC_SYNTHESIS_RULES.filter((r) => !existingIds.has(r.id));

  return [...enrichedBase, ...v42Curated, ...newDynamic];
}
