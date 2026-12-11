import { CARDS_V4, CARDS_V4_BY_ID, resolveCardIdToV4 } from '../data/knowledge/cardsV4';
import {
  CORRESPONDENCES,
  COURT_RANKS_BY_NAME,
  NUMEROLOGY_PROFILES,
  PSYCHOLOGY_PROFILES,
  SYMBOL_ELEMENTS,
} from '../data/knowledge/correspondencesAndPsychology';
import {
  MAJOR_ESOTERIC_BY_JSON_ID,
  type ExpansionMajorEsotericEntry,
} from '../data/knowledge/expansionModule';
import { getInterpretationV4 } from '../data/knowledge/interpretationsV4';
import { resolveLocalizedV4 } from '../data/knowledge/localization';
import { CLAIMS_BY_ID, SOURCES_BY_ID } from '../data/knowledge/sourcesAndClaims';
import { SOLAR_MODEL_V4, SPREADS_V4, SPREADS_V4_BY_ID } from '../data/knowledge/spreadsV4';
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

export function getCard(cardIdOrLegacy: string): TarotCardV4 | undefined {
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return undefined;
  return CARDS_V4_BY_ID[v4Id];
}

export function getAllCards(): TarotCardV4[] {
  return CARDS_V4;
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

export function getSymbolism(
  cardIdOrLegacy: string,
  deckId?: string,
  options?: { includeGeneral?: boolean; traditionId?: TraditionId }
): SymbolElement[] {
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return [];

  const includeGeneral =
    options?.includeGeneral ??
    (!options?.traditionId || options.traditionId === 'arcana_editorial');

  return SYMBOL_ELEMENTS.filter((sym) => {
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

    // editorial_general
    return includeGeneral;
  });
}

export function getPsychologyProfile(
  cardIdOrLegacy: string,
  traditionId: TraditionId = 'arcana_editorial'
): PsychologyProfile | undefined {
  if (traditionId !== 'arcana_editorial' && traditionId !== 'jungian_lens') {
    return undefined;
  }
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return undefined;
  return PSYCHOLOGY_PROFILES.find(
    (p) => p.cardId === v4Id && p.traditionId === traditionId
  );
}

export function getCorrespondences(
  cardIdOrLegacy: string,
  traditionId?: TraditionId
): Correspondence[] {
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return [];
  return CORRESPONDENCES.filter((corr) => {
    if (corr.cardId !== v4Id) return false;
    if (traditionId) {
      return corr.traditionId === traditionId;
    }
    return true;
  });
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

export function getInterpretation(params: {
  cardId: string;
  traditionId?: TraditionId;
  orientation?: 'upright' | 'reversed';
  context?: InterpretationContextKey;
  deckId?: string;
}): ResolvedInterpretationResult {
  const traditionId = params.traditionId ?? 'arcana_editorial';
  const tradition = TRADITIONS_BY_ID[traditionId] ?? TRADITIONS_BY_ID.arcana_editorial;
  const card = getCard(params.cardId);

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
  const res = getInterpretationV4(card.id, tradition.id, orientation);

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

  const correspondences = getCorrespondences(card.id, tradition.id);
  const symbolism = getSymbolism(card.id, params.deckId, {
    traditionId: tradition.id,
    includeGeneral: tradition.id === 'arcana_editorial',
  });
  const psychologyProfile =
    tradition.id === 'arcana_editorial' || tradition.id === 'jungian_lens'
      ? getPsychologyProfile(card.id, tradition.id)
      : undefined;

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

export function getInterpretationBundle(params: {
  cardId: string;
  config: InterpretationConfigSnapshot;
  orientation?: 'upright' | 'reversed';
  context?: InterpretationContextKey;
  deckId?: string;
}): {
  mode: InterpretationConfigSnapshot['interpretationDisplayMode'];
  primary: ResolvedInterpretationResult;
  additionals: ResolvedInterpretationResult[];
  standalone?: ResolvedInterpretationResult;
} {
  const orientation = params.orientation ?? 'upright';
  const primary = getInterpretation({
    cardId: params.cardId,
    traditionId: params.config.baseInterpretationSystem,
    orientation,
    context: params.context,
    deckId: params.deckId,
  });
  const additionals = params.config.enabledAdditionalTraditions.map((tradId) =>
    getInterpretation({
      cardId: params.cardId,
      traditionId: tradId,
      orientation,
      context: params.context,
      deckId: params.deckId,
    })
  );
  const standalone = params.config.standaloneTraditionId
    ? getInterpretation({
        cardId: params.cardId,
        traditionId: params.config.standaloneTraditionId,
        orientation,
        context: params.context,
        deckId: params.deckId,
      })
    : undefined;

  return {
    mode: params.config.interpretationDisplayMode,
    primary,
    additionals,
    standalone,
  };
}

export function getTraditionCoverage(
  traditionId: TraditionId,
  deckId?: string
): TraditionCoverageStats {
  const tradition = TRADITIONS_BY_ID[traditionId] ?? TRADITIONS_BY_ID.arcana_editorial;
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

  for (const card of CARDS_V4) {
    const up = getInterpretation({
      cardId: card.id,
      traditionId: tradition.id,
      orientation: 'upright',
      deckId,
    });
    if (up.status === 'full') fullCardIds.push(card.id);
    else if (up.status === 'partial') partialCardIds.push(card.id);
    else missingCardIds.push(card.id);

    if (up.interpretation) {
      thematicContextCount += getAvailableContexts(up.interpretation).length;
    }
    if (getPsychologyProfile(card.id, tradition.id)) {
      psychologyCount += 1;
    }
    correspondenceCount += getCorrespondences(card.id, tradition.id).length;
    symbolismCount += getSymbolism(card.id, targetDeck, {
      traditionId: tradition.id,
      includeGeneral: tradition.id === 'arcana_editorial',
    }).length;

    if (tradition.supportsReversed) {
      const rev = getInterpretation({
        cardId: card.id,
        traditionId: tradition.id,
        orientation: 'reversed',
        deckId,
      });
      if (rev.status === 'full') reversedFullCount += 1;
      else if (rev.status === 'partial') reversedPartialCount += 1;
      if (rev.interpretation) {
        thematicContextCount += getAvailableContexts(rev.interpretation).length;
      }
    }
  }

  return {
    traditionId: tradition.id,
    totalCards: CARDS_V4.length,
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

export function getNumerologyProfilesForCard(cardIdOrLegacy: string): NumerologyProfile[] {
  const card = getCard(cardIdOrLegacy);
  if (!card) return [];
  if (card.arcanaType === 'major') {
    return NUMEROLOGY_PROFILES.filter(
      (n) => n.targetType === 'card' && n.targetRef === card.id
    );
  }
  if (card.number <= 10) {
    return NUMEROLOGY_PROFILES.filter(
      (n) => n.targetType === 'number' && n.targetRef === String(card.number)
    );
  }
  return [];
}

export function getCourtRankProfile(cardIdOrLegacy: string): CourtRankProfile | undefined {
  const card = getCard(cardIdOrLegacy);
  if (!card || card.arcanaType !== 'minor' || card.number < 11) return undefined;
  const rankName = (card.rank.charAt(0).toUpperCase() + card.rank.slice(1)) as CourtRankV4;
  return COURT_RANKS_BY_NAME[rankName];
}

export function getMajorEsotericLayer(
  cardIdOrLegacy: string
): ExpansionMajorEsotericEntry | undefined {
  const card = getCard(cardIdOrLegacy);
  if (!card || card.arcanaType !== 'major') return undefined;
  return MAJOR_ESOTERIC_BY_JSON_ID[card.slug];
}

export function getSpread(spreadId: string): SpreadV4 | undefined {
  return SPREADS_V4_BY_ID[spreadId];
}

export function getAllSpreads(): SpreadV4[] {
  return SPREADS_V4;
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

export function resolveCardId(cardIdOrLegacy: string): CardIdV4 | undefined {
  return resolveCardIdToV4(cardIdOrLegacy);
}
