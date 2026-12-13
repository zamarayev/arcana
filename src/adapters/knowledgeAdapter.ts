import { createAsyncCache } from '../data/knowledge/asyncCache';
import {
  loadCardsV4,
  loadCardsV4Array,
  resolveCardIdFromLoaded,
  resolveCardIdToV4,
} from '../data/knowledge/cardsV4';
import {
  loadCorrespondences,
  loadCourtRanksByName,
  loadNumerologyProfiles,
  loadPsychologyProfiles,
  loadSymbolElements,
} from '../data/knowledge/correspondencesAndPsychology';
import {
  loadExpansionModule,
  type ExpansionMajorEsotericEntry,
} from '../data/knowledge/expansionModule';
import {
  getInterpretationV4,
  loadInterpretationsV4,
} from '../data/knowledge/interpretationsV4';
import { resolveLocalizedV4 } from '../data/knowledge/localization';
import { CLAIMS_BY_ID, SOURCES_BY_ID } from '../data/knowledge/sourcesAndClaims';
import { loadSpreadsV4, loadSpreadsV4ById, SOLAR_MODEL_V4 } from '../data/knowledge/spreadsV4';
import { DECKS, DECKS_BY_ID, TRADITIONS, TRADITIONS_BY_ID } from '../data/knowledge/traditionsAndDecks';
import type { InterpretationConfigSnapshot } from '../domain/types';
import type {
  Bcp47Locale,
  CardIdV4,
  Claim,
  Correspondence,
  CourtRankProfile,
  CourtRankV4,
  Deck,
  Interpretation,
  InterpretationCompleteness,
  InterpretationContextKey,
  LocalizedTextV4,
  NumerologyProfile,
  PsychologyProfile,
  RecordProvenanceV42,
  SolarModel,
  Source,
  SpreadV4,
  SymbolElement,
  TarotCardV4,
  Tradition,
  TraditionId,
} from '../domain/types/knowledge';

export interface ResolvedInterpretationResult {
  card?: TarotCardV4;
  tradition: Tradition;
  interpretation?: Interpretation;
  contextText?: LocalizedTextV4;
  status: InterpretationCompleteness;
  isPartial: boolean;
  reversalUnsupported: boolean;
  hasContent: boolean;
  correspondences: Correspondence[];
  symbolism: SymbolElement[];
}

export interface TraditionCoverageStats {
  traditionId: TraditionId;
  totalCards: number;
  fullCardIds: CardIdV4[];
  partialCardIds: CardIdV4[];
  missingCardIds: CardIdV4[];
  fullCount: number;
  partialCount: number;
  missingCount: number;
  reversedFullCount: number;
  reversedPartialCount: number;
  supportsReversed: boolean;
  isPsychologicalLens: boolean;
  psychologyCount?: number;
  symbolismCount?: number;
  correspondenceCount?: number;
  thematicContextCount?: number;
}

export async function getCard(cardIdOrLegacy: string): Promise<TarotCardV4 | undefined> {
  const data = await loadCardsV4();
  const v4Id = resolveCardIdFromLoaded(data, cardIdOrLegacy);
  if (!v4Id) return undefined;
  return data.cardsById[v4Id];
}

export async function getAllCards(): Promise<TarotCardV4[]> {
  return loadCardsV4Array();
}

export function getTraditions(): Tradition[] {
  return TRADITIONS;
}

export function getTradition(traditionId: TraditionId): Tradition | undefined {
  return TRADITIONS_BY_ID[traditionId];
}

export function getDecks(): Deck[] {
  return DECKS;
}

export function getDeck(deckId: string): Deck | undefined {
  return DECKS_BY_ID[deckId];
}

export function getDeckForTradition(traditionId: TraditionId): string | undefined {
  switch (traditionId) {
    case 'arcana_editorial':
      return 'deck_arcana_rws';
    case 'rws':
      return 'deck_rws_1909';
    case 'marseille':
      return 'deck_marseille_conver';
    case 'thoth':
      return 'deck_thoth_harris';
    default:
      return undefined;
  }
}

function filterSymbolismForCard(
  allSymbols: SymbolElement[],
  v4Id: CardIdV4,
  deckId?: string,
  options?: { includeGeneral?: boolean; traditionId?: TraditionId }
): SymbolElement[] {
  const includeGeneral =
    options?.includeGeneral ??
    (!options?.traditionId || options.traditionId === 'arcana_editorial');

  return allSymbols.filter((sym) => {
    if (sym.cardId !== v4Id) return false;

    if (sym.scope === 'deck_specific') {
      if (!deckId || sym.deckId !== deckId) return false;
      if (options?.traditionId && sym.traditionId && sym.traditionId !== options.traditionId) {
        return false;
      }
      return true;
    }

    if (sym.scope === 'tradition_general') {
      if (options?.traditionId) return sym.traditionId === options.traditionId;
      return true;
    }

    return includeGeneral;
  });
}

export async function getSymbolism(
  cardIdOrLegacy: string,
  deckId?: string,
  options?: { includeGeneral?: boolean; traditionId?: TraditionId }
): Promise<SymbolElement[]> {
  const [v4Id, allSymbols] = await Promise.all([
    resolveCardIdToV4(cardIdOrLegacy),
    loadSymbolElements(),
  ]);
  if (!v4Id) return [];
  return filterSymbolismForCard(allSymbols, v4Id, deckId, options);
}

export async function getPsychologyProfile(
  cardIdOrLegacy: string,
  traditionId: TraditionId = 'arcana_editorial'
): Promise<PsychologyProfile | undefined> {
  if (traditionId !== 'arcana_editorial' && traditionId !== 'jungian_lens') {
    return undefined;
  }
  const [v4Id, allProfiles] = await Promise.all([
    resolveCardIdToV4(cardIdOrLegacy),
    loadPsychologyProfiles(),
  ]);
  if (!v4Id) return undefined;
  return allProfiles.find(
    (p) => p.cardId === v4Id && p.traditionId === traditionId
  );
}

function filterCorrespondencesForCard(
  allCorrespondences: Correspondence[],
  v4Id: CardIdV4,
  traditionId?: TraditionId
): Correspondence[] {
  return allCorrespondences.filter((corr) => {
    if (corr.cardId !== v4Id) return false;
    if (traditionId) {
      return corr.traditionId === traditionId;
    }
    return true;
  });
}

export async function getCorrespondences(
  cardIdOrLegacy: string,
  traditionId?: TraditionId
): Promise<Correspondence[]> {
  const [v4Id, allCorrespondences] = await Promise.all([
    resolveCardIdToV4(cardIdOrLegacy),
    loadCorrespondences(),
  ]);
  if (!v4Id) return [];
  return filterCorrespondencesForCard(allCorrespondences, v4Id, traditionId);
}

function hasNonEmptyLocalized(value: LocalizedTextV4 | undefined): boolean {
  if (!value) return false;
  return Object.values(value.translations).some(
    (entry) => Boolean(entry && entry.text.trim().length > 0)
  );
}

const CANONICAL_CONTEXT_ORDER: InterpretationContextKey[] = [
  'general',
  'love',
  'career',
  'finance',
  'family',
  'friendship',
  'self_discovery',
  'creativity',
  'wellbeing',
  'spirituality',
  'choices',
  'advice',
];

export function getAvailableContexts(
  interpretation: Interpretation | undefined
): InterpretationContextKey[] {
  if (!interpretation) return [];
  return CANONICAL_CONTEXT_ORDER.filter((key) =>
    hasNonEmptyLocalized(interpretation.contexts[key])
  );
}

export function getInterpretationProvenance(
  interpretation: Interpretation | undefined,
  contextKey?: InterpretationContextKey
): RecordProvenanceV42 | undefined {
  if (!interpretation) return undefined;
  if (contextKey && interpretation.contextProvenance?.[contextKey]) {
    return interpretation.contextProvenance[contextKey];
  }
  return interpretation.provenance;
}

export function evaluateInterpretationCompleteness(params: {
  tradition: Tradition;
  orientation: 'upright' | 'reversed';
  interpretation?: Interpretation;
  correspondences: Correspondence[];
  symbolism: SymbolElement[];
  psychologyProfile?: PsychologyProfile;
}): InterpretationCompleteness {
  const { tradition, orientation, interpretation, correspondences, symbolism } = params;

  if (orientation === 'reversed' && !tradition.supportsReversed) {
    return 'unsupported_reversal';
  }

  if (interpretation) {
    const hasMeaning = hasNonEmptyLocalized(interpretation.meaning);
    if (!hasMeaning) {
      return orientation === 'upright' && (correspondences.length > 0 || symbolism.length > 0)
        ? 'partial'
        : 'missing';
    }

    const hasCoreFields =
      hasMeaning &&
      hasNonEmptyLocalized(interpretation.advice) &&
      hasNonEmptyLocalized(interpretation.light) &&
      hasNonEmptyLocalized(interpretation.shadow) &&
      hasNonEmptyLocalized(interpretation.warning);

    if (tradition.id === 'jungian_lens') {
      // Reflective psychological model only (never a full traditional tarot system)
      return hasMeaning &&
        hasNonEmptyLocalized(interpretation.light) &&
        hasNonEmptyLocalized(interpretation.shadow) &&
        hasNonEmptyLocalized(interpretation.advice)
        ? 'partial'
        : 'missing';
    }

    if (tradition.id === 'arcana_editorial') {
      const hasSpheres =
        hasNonEmptyLocalized(interpretation.contexts.general) &&
        hasNonEmptyLocalized(interpretation.contexts.love) &&
        hasNonEmptyLocalized(interpretation.contexts.career) &&
        hasNonEmptyLocalized(interpretation.contexts.finance);
      const hasQuestions = interpretation.reflectionQuestions.some((q) =>
        hasNonEmptyLocalized(q)
      );
      return hasCoreFields && hasSpheres && hasQuestions ? 'full' : 'partial';
    }

    if (tradition.id === 'golden_dawn') {
      return hasCoreFields && correspondences.length > 0 ? 'full' : 'partial';
    }

    // rws, marseille, thoth, etteilla, french_occult
    return hasCoreFields ? 'full' : 'partial';
  }

  if (orientation === 'upright' && (correspondences.length > 0 || symbolism.length > 0)) {
    return 'partial';
  }

  return 'missing';
}

export async function getInterpretation(params: {
  cardId: string;
  traditionId?: TraditionId;
  orientation?: 'upright' | 'reversed';
  context?: InterpretationContextKey;
  deckId?: string;
}): Promise<ResolvedInterpretationResult> {
  const traditionId = params.traditionId ?? 'arcana_editorial';
  const tradition = TRADITIONS_BY_ID[traditionId] ?? TRADITIONS_BY_ID.arcana_editorial;
  const card = await getCard(params.cardId);

  if (!card) {
    return {
      tradition,
      status: 'missing',
      isPartial: false,
      reversalUnsupported: false,
      hasContent: false,
      correspondences: [],
      symbolism: [],
    };
  }

  const orientation = params.orientation ?? 'upright';
  if (orientation === 'reversed' && !tradition.supportsReversed) {
    return {
      card,
      tradition,
      interpretation: undefined,
      contextText: undefined,
      status: 'unsupported_reversal',
      isPartial: false,
      reversalUnsupported: true,
      hasContent: false,
      correspondences: [],
      symbolism: [],
    };
  }

  const [res, correspondences, symbolism, psychologyProfile] = await Promise.all([
    getInterpretationV4(card.id, tradition.id, orientation),
    getCorrespondences(card.id, tradition.id),
    getSymbolism(card.id, params.deckId, {
      traditionId: tradition.id,
      includeGeneral: tradition.id === 'arcana_editorial',
    }),
    tradition.id === 'arcana_editorial' || tradition.id === 'jungian_lens'
      ? getPsychologyProfile(card.id, tradition.id)
      : Promise.resolve(undefined),
  ]);

  if (res.reversalUnsupported) {
    return {
      card,
      tradition,
      interpretation: undefined,
      contextText: undefined,
      status: 'unsupported_reversal',
      isPartial: false,
      reversalUnsupported: true,
      hasContent: false,
      correspondences: [],
      symbolism: [],
    };
  }

  const contextKey = params.context ?? 'general';
  const contextText = res.interpretation?.contexts[contextKey];

  const status = evaluateInterpretationCompleteness({
    tradition,
    orientation,
    interpretation: res.interpretation,
    correspondences,
    symbolism,
    psychologyProfile,
  });

  if (res.interpretation) {
    return {
      card,
      tradition,
      interpretation: res.interpretation,
      contextText,
      status,
      isPartial: status === 'partial',
      reversalUnsupported: false,
      hasContent: status === 'full' || status === 'partial',
      correspondences,
      symbolism,
    };
  }

  return {
    card,
    tradition,
    interpretation: undefined,
    contextText: undefined,
    status,
    isPartial: status === 'partial',
    reversalUnsupported: false,
    hasContent: status === 'partial',
    correspondences: orientation === 'upright' ? correspondences : [],
    symbolism: orientation === 'upright' ? symbolism : [],
  };
}

export async function getInterpretationBundle(params: {
  cardId: string;
  config: InterpretationConfigSnapshot;
  orientation?: 'upright' | 'reversed';
  context?: InterpretationContextKey;
  deckId?: string;
}): Promise<{
  mode: InterpretationConfigSnapshot['interpretationDisplayMode'];
  primary: ResolvedInterpretationResult;
  additionals: ResolvedInterpretationResult[];
  standalone?: ResolvedInterpretationResult;
}> {
  const orientation = params.orientation ?? 'upright';
  const [primary, additionals, standalone] = await Promise.all([
    getInterpretation({
      cardId: params.cardId,
      traditionId: params.config.baseInterpretationSystem,
      orientation,
      context: params.context,
      deckId: params.deckId,
    }),
    Promise.all(
      params.config.enabledAdditionalTraditions.map((tradId) =>
        getInterpretation({
          cardId: params.cardId,
          traditionId: tradId,
          orientation,
          context: params.context,
          deckId: params.deckId,
        })
      )
    ),
    params.config.standaloneTraditionId
      ? getInterpretation({
          cardId: params.cardId,
          traditionId: params.config.standaloneTraditionId,
          orientation,
          context: params.context,
          deckId: params.deckId,
        })
      : Promise.resolve(undefined),
  ]);

  return {
    mode: params.config.interpretationDisplayMode,
    primary,
    additionals,
    standalone,
  };
}

function computeCoverageStatsForTradition(
  tradition: Tradition,
  cardsV4: TarotCardV4[],
  interpByKey: Map<string, Interpretation>,
  allCorrespondences: Correspondence[],
  allSymbols: SymbolElement[],
  psychSet: Set<string>,
  deckId?: string
): TraditionCoverageStats {
  const fullCardIds: CardIdV4[] = [];
  const partialCardIds: CardIdV4[] = [];
  const missingCardIds: CardIdV4[] = [];
  let reversedFullCount = 0;
  let reversedPartialCount = 0;

  let psychologyCount = 0;
  let symbolismCount = 0;
  let correspondenceCount = 0;
  let thematicContextCount = 0;

  const targetDeck = deckId ?? getDeckForTradition(tradition.id);

  for (const card of cardsV4) {
    const upInterp = interpByKey.get(`${card.id}::${tradition.id}::upright`);
    const cardCorr = filterCorrespondencesForCard(allCorrespondences, card.id, tradition.id);
    const cardSymDefault = filterSymbolismForCard(allSymbols, card.id, deckId, {
      traditionId: tradition.id,
      includeGeneral: tradition.id === 'arcana_editorial',
    });
    const cardSymTarget = filterSymbolismForCard(allSymbols, card.id, targetDeck, {
      traditionId: tradition.id,
      includeGeneral: tradition.id === 'arcana_editorial',
    });
    const hasPsych = psychSet.has(`${card.id}::${tradition.id}`);

    const upStatus = evaluateInterpretationCompleteness({
      tradition,
      orientation: 'upright',
      interpretation: upInterp,
      correspondences: cardCorr,
      symbolism: cardSymDefault,
    });
    if (upStatus === 'full') fullCardIds.push(card.id);
    else if (upStatus === 'partial') partialCardIds.push(card.id);
    else missingCardIds.push(card.id);

    if (upInterp) {
      thematicContextCount += getAvailableContexts(upInterp).length;
    }
    if (hasPsych) {
      psychologyCount += 1;
    }
    correspondenceCount += cardCorr.length;
    symbolismCount += cardSymTarget.length;

    if (tradition.supportsReversed) {
      const revInterp = interpByKey.get(`${card.id}::${tradition.id}::reversed`);
      const revStatus = evaluateInterpretationCompleteness({
        tradition,
        orientation: 'reversed',
        interpretation: revInterp,
        correspondences: cardCorr,
        symbolism: cardSymDefault,
      });
      if (revStatus === 'full') reversedFullCount += 1;
      else if (revStatus === 'partial') reversedPartialCount += 1;
      if (revInterp) {
        thematicContextCount += getAvailableContexts(revInterp).length;
      }
    }
  }

  return {
    traditionId: tradition.id,
    totalCards: cardsV4.length,
    fullCardIds,
    partialCardIds,
    missingCardIds,
    fullCount: fullCardIds.length,
    partialCount: partialCardIds.length,
    missingCount: missingCardIds.length,
    reversedFullCount,
    reversedPartialCount,
    supportsReversed: tradition.supportsReversed,
    isPsychologicalLens: tradition.isPsychologicalLens,
    psychologyCount,
    symbolismCount,
    correspondenceCount,
    thematicContextCount,
  };
}

export async function getTraditionCoverage(
  traditionId: TraditionId,
  deckId?: string
): Promise<TraditionCoverageStats> {
  const tradition = TRADITIONS_BY_ID[traditionId] ?? TRADITIONS_BY_ID.arcana_editorial;
  const needsPsych =
    tradition.id === 'arcana_editorial' || tradition.id === 'jungian_lens';

  const [cardsV4, interpretations, allCorrespondences, allSymbols, psychProfiles] =
    await Promise.all([
      loadCardsV4Array(),
      loadInterpretationsV4(),
      loadCorrespondences(),
      loadSymbolElements(),
      needsPsych ? loadPsychologyProfiles() : Promise.resolve([]),
    ]);

  const interpByKey = new Map<string, Interpretation>();
  for (const interp of interpretations) {
    interpByKey.set(`${interp.cardId}::${interp.traditionId}::${interp.orientation}`, interp);
  }
  const psychSet = new Set(psychProfiles.map((p) => `${p.cardId}::${p.traditionId}`));

  return computeCoverageStatsForTradition(
    tradition,
    cardsV4,
    interpByKey,
    allCorrespondences,
    allSymbols,
    psychSet,
    deckId
  );
}

const allTraditionCoveragesCache = createAsyncCache<
  Record<TraditionId, TraditionCoverageStats>
>(async () => {
  const [cardsV4, interpretations, allCorrespondences, allSymbols, psychProfiles] =
    await Promise.all([
      loadCardsV4Array(),
      loadInterpretationsV4(),
      loadCorrespondences(),
      loadSymbolElements(),
      loadPsychologyProfiles(),
    ]);

  const interpByKey = new Map<string, Interpretation>();
  for (const interp of interpretations) {
    interpByKey.set(`${interp.cardId}::${interp.traditionId}::${interp.orientation}`, interp);
  }
  const psychSet = new Set(psychProfiles.map((p) => `${p.cardId}::${p.traditionId}`));

  const entries = TRADITIONS.map((tradition) => [
    tradition.id,
    computeCoverageStatsForTradition(
      tradition,
      cardsV4,
      interpByKey,
      allCorrespondences,
      allSymbols,
      psychSet
    ),
  ]);

  return Object.fromEntries(entries) as Record<TraditionId, TraditionCoverageStats>;
});

export function getAllTraditionCoverages(): Promise<
  Record<TraditionId, TraditionCoverageStats>
> {
  return allTraditionCoveragesCache.load();
}

export function getAllTraditionCoveragesCache() {
  return allTraditionCoveragesCache;
}

export async function getNumerologyProfilesForCard(
  cardIdOrLegacy: string
): Promise<NumerologyProfile[]> {
  const [card, numerologyProfiles] = await Promise.all([
    getCard(cardIdOrLegacy),
    loadNumerologyProfiles(),
  ]);
  if (!card) return [];
  if (card.arcanaType === 'major') {
    return numerologyProfiles.filter(
      (n) => n.targetType === 'card' && n.targetRef === card.id
    );
  }
  if (card.number <= 10) {
    return numerologyProfiles.filter(
      (n) => n.targetType === 'number' && n.targetRef === String(card.number)
    );
  }
  return [];
}

export async function getCourtRankProfile(
  cardIdOrLegacy: string
): Promise<CourtRankProfile | undefined> {
  const [card, courtRanksByName] = await Promise.all([
    getCard(cardIdOrLegacy),
    loadCourtRanksByName(),
  ]);
  if (!card || card.arcanaType !== 'minor' || card.number < 11) return undefined;
  const rankName = (card.rank.charAt(0).toUpperCase() + card.rank.slice(1)) as CourtRankV4;
  return courtRanksByName[rankName];
}

export async function getMajorEsotericLayer(
  cardIdOrLegacy: string
): Promise<ExpansionMajorEsotericEntry | undefined> {
  const [card, expansion] = await Promise.all([
    getCard(cardIdOrLegacy),
    loadExpansionModule(),
  ]);
  if (!card || card.arcanaType !== 'major') return undefined;
  return expansion.majorEsotericByJsonId[card.slug];
}

export async function getSpread(spreadId: string): Promise<SpreadV4 | undefined> {
  const byId = await loadSpreadsV4ById();
  return byId[spreadId];
}

export async function getAllSpreads(): Promise<SpreadV4[]> {
  return loadSpreadsV4();
}

export function getSolarModel(): SolarModel {
  return SOLAR_MODEL_V4;
}

export function resolveText(value: LocalizedTextV4 | undefined, locale: Bcp47Locale) {
  return resolveLocalizedV4(value, locale);
}

export function getClaimsAndSources(claimRefs: string[]): {
  claims: Claim[];
  sources: Source[];
} {
  const claims: Claim[] = [];
  const sourceIds = new Set<string>();

  for (const ref of claimRefs) {
    const claim = CLAIMS_BY_ID[ref];
    if (!claim) continue;
    claims.push(claim);
    for (const sRef of claim.sourceRefs) {
      sourceIds.add(sRef);
    }
  }

  const sources: Source[] = [];
  for (const sId of sourceIds) {
    const src = SOURCES_BY_ID[sId];
    if (src) sources.push(src);
  }

  return { claims, sources };
}

export function resolveCardId(cardIdOrLegacy: string): Promise<CardIdV4 | undefined> {
  return resolveCardIdToV4(cardIdOrLegacy);
}
