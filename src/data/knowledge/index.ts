import {
  CARDS_V4,
  CARDS_V4_BY_ID,
  JSON_ID_TO_V4_ID,
  LEGACY_ID_MAPPINGS,
  V4_ID_TO_JSON_ID,
  migrateLegacyReadings,
  resolveCardIdToV4,
} from './cardsV4';
import {
  CORRESPONDENCES,
  COURT_RANKS_BY_NAME,
  COURT_RANK_PROFILES,
  NUMEROLOGY_PROFILES,
  PSYCHOLOGY_PROFILES,
  SYMBOL_ELEMENTS,
} from './correspondencesAndPsychology';
import {
  EXPANSION_ANALYSIS_RULES,
  EXPANSION_COURT_MATRIX,
  EXPANSION_MAJOR_ESOTERIC,
  EXPANSION_META,
  EXPANSION_MODULE,
  EXPANSION_NUMEROLOGY,
  EXPANSION_SPREADS,
  MAJOR_ESOTERIC_BY_JSON_ID,
} from './expansionModule';
import { BASE_INTERPRETATIONS_V4, INTERPRETATIONS_V4, getInterpretationV4 } from './interpretationsV4';
import { SUPPLEMENT_V4_1_META, SUPPLEMENT_V4_1_RECORDS } from './supplementV41';
import { makeLocalizedV4, resolveLocalizedV4, toSimpleLocalizedText } from './localization';
import { CLAIMS, CLAIMS_BY_ID, SOURCES, SOURCES_BY_ID } from './sourcesAndClaims';
import {
  MANIFEST_V4,
  SOLAR_MODEL_V4,
  SPREADS_V4,
  SPREADS_V4_BY_ID,
  toLegacyRuntimeSpread,
} from './spreadsV4';
import { SYNTHESIS_RULES_V4 } from './synthesisRules';
import { DECKS, DECKS_BY_ID, TRADITIONS, TRADITIONS_BY_ID } from './traditionsAndDecks';
import type { KnowledgePackageDataset } from '../../validation/integrityValidator';

export const KNOWLEDGE_PACKAGE_V4: KnowledgePackageDataset = {
  manifest: MANIFEST_V4,
  cards: CARDS_V4,
  traditions: TRADITIONS,
  decks: DECKS,
  interpretations: INTERPRETATIONS_V4,
  symbols: SYMBOL_ELEMENTS,
  psychologyProfiles: PSYCHOLOGY_PROFILES,
  correspondences: CORRESPONDENCES,
  numerologyProfiles: NUMEROLOGY_PROFILES,
  courtRankProfiles: COURT_RANK_PROFILES,
  sources: SOURCES,
  claims: CLAIMS,
  spreads: SPREADS_V4,
  solarModel: SOLAR_MODEL_V4,
  synthesisRules: SYNTHESIS_RULES_V4,
};

export {
  CARDS_V4,
  CARDS_V4_BY_ID,
  CLAIMS,
  CLAIMS_BY_ID,
  CORRESPONDENCES,
  COURT_RANKS_BY_NAME,
  COURT_RANK_PROFILES,
  DECKS,
  DECKS_BY_ID,
  EXPANSION_ANALYSIS_RULES,
  EXPANSION_COURT_MATRIX,
  EXPANSION_MAJOR_ESOTERIC,
  EXPANSION_META,
  EXPANSION_MODULE,
  EXPANSION_NUMEROLOGY,
  EXPANSION_SPREADS,
  BASE_INTERPRETATIONS_V4,
  INTERPRETATIONS_V4,
  SUPPLEMENT_V4_1_META,
  SUPPLEMENT_V4_1_RECORDS,
  JSON_ID_TO_V4_ID,
  LEGACY_ID_MAPPINGS,
  MAJOR_ESOTERIC_BY_JSON_ID,
  MANIFEST_V4,
  NUMEROLOGY_PROFILES,
  PSYCHOLOGY_PROFILES,
  SOLAR_MODEL_V4,
  SOURCES,
  SOURCES_BY_ID,
  SPREADS_V4,
  SPREADS_V4_BY_ID,
  SYMBOL_ELEMENTS,
  SYNTHESIS_RULES_V4,
  TRADITIONS,
  TRADITIONS_BY_ID,
  V4_ID_TO_JSON_ID,
  getInterpretationV4,
  makeLocalizedV4,
  migrateLegacyReadings,
  resolveCardIdToV4,
  resolveLocalizedV4,
  toLegacyRuntimeSpread,
  toSimpleLocalizedText,
};
