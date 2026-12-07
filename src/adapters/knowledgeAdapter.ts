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
import type {
  Bcp47Locale,
  CardIdV4,
  Claim,
  Correspondence,
  CourtRankProfile,
  CourtRankV4,
  Deck,
  Interpretation,
  InterpretationContextKey,
  LocalizedTextV4,
  NumerologyProfile,
  PsychologyProfile,
  SolarModel,
  Source,
  SpreadV4,
  SymbolElement,
  TarotCardV4,
  Tradition,
  TraditionId,
} from '../domain/types/knowledge';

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

export function getInterpretation(params: {
  cardId: string;
  traditionId?: TraditionId;
  orientation?: 'upright' | 'reversed';
  context?: InterpretationContextKey;
}): {
  card?: TarotCardV4;
  tradition: Tradition;
  interpretation?: Interpretation;
  contextText?: LocalizedTextV4;
  reversalUnsupported: boolean;
} {
  const traditionId = params.traditionId ?? 'arcana_editorial';
  const tradition = TRADITIONS_BY_ID[traditionId] ?? TRADITIONS_BY_ID.arcana_editorial;
  const card = getCard(params.cardId);

  if (!card) {
    return { tradition, reversalUnsupported: false };
  }

  const orientation = params.orientation ?? 'upright';
  const res = getInterpretationV4(card.id, tradition.id, orientation);
  const contextKey = params.context ?? 'general';
  const contextText = res.interpretation?.contexts[contextKey];

  return {
    card,
    tradition,
    interpretation: res.interpretation,
    contextText,
    reversalUnsupported: res.reversalUnsupported,
  };
}

export function getSymbolism(cardIdOrLegacy: string, deckId?: string): SymbolElement[] {
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return [];
  return SYMBOL_ELEMENTS.filter((sym) => {
    if (sym.cardId !== v4Id) return false;
    if (deckId && sym.scope === 'deck_specific') {
      return sym.deckId === deckId;
    }
    return true;
  });
}

export function getPsychologyProfile(cardIdOrLegacy: string): PsychologyProfile | undefined {
  const v4Id = resolveCardIdToV4(cardIdOrLegacy);
  if (!v4Id) return undefined;
  return PSYCHOLOGY_PROFILES.find((p) => p.cardId === v4Id);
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
      return corr.traditionId === traditionId || corr.traditionId === 'arcana_editorial';
    }
    return true;
  });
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
