import type { KnowledgePackageDataset } from '../../validation/integrityValidator';
import { createAsyncCache } from './asyncCache';
import {
  loadCardsV4,
  loadCardsV4Array,
  loadCardsV4ById,
  migrateLegacyReadings,
  resolveCardIdToV4,
} from './cardsV4';
import {
  loadCorrespondences,
  loadCourtRankProfiles,
  loadCourtRanksByName,
  loadNumerologyProfiles,
  loadPsychologyProfiles,
  loadSymbolElements,
} from './correspondencesAndPsychology';
import { loadExpansionModule } from './expansionModule';
import {
  getInterpretationV4,
  loadBaseInterpretationsV4,
  loadInterpretationsV4,
} from './interpretationsV4';
import { makeLocalizedV4, resolveLocalizedV4, toSimpleLocalizedText } from './localization';
import { CLAIMS, CLAIMS_BY_ID, SOURCES, SOURCES_BY_ID } from './sourcesAndClaims';
import {
  MANIFEST_V4,
  SOLAR_MODEL_V4,
  getSpreadsV4Cache,
  loadSpreadsV4,
  loadSpreadsV4ById,
  toLegacyRuntimeSpread,
} from './spreadsV4';
import { loadSynthesisRulesV4 } from './synthesisRules';
import { loadSupplementV41 } from './supplementV41';
import { DECKS, DECKS_BY_ID, TRADITIONS, TRADITIONS_BY_ID } from './traditionsAndDecks';
import {
  V42_DYNAMIC_SYNTHESIS_RULES,
  loadV42CombinationRecords,
  loadV42CorrespondenceRecords,
  loadV42ModuleStats,
  loadV42PsychologyRecords,
  loadV42SymbolRecords,
  loadV42ThematicRecords,
} from './v42Loaders';

const knowledgePackageCache = createAsyncCache<KnowledgePackageDataset>(async () => {
  const [
    cards,
    interpretations,
    symbols,
    psychologyProfiles,
    correspondences,
    numerologyProfiles,
    courtRankProfiles,
    synthesisRules,
    spreads,
  ] = await Promise.all([
    loadCardsV4Array(),
    loadInterpretationsV4(),
    loadSymbolElements(),
    loadPsychologyProfiles(),
    loadCorrespondences(),
    loadNumerologyProfiles(),
    loadCourtRankProfiles(),
    loadSynthesisRulesV4(),
    loadSpreadsV4(),
  ]);

  return {
    manifest: MANIFEST_V4,
    cards,
    traditions: TRADITIONS,
    decks: DECKS,
    interpretations,
    symbols,
    psychologyProfiles,
    correspondences,
    numerologyProfiles,
    courtRankProfiles,
    sources: SOURCES,
    claims: CLAIMS,
    spreads,
    solarModel: SOLAR_MODEL_V4,
    synthesisRules,
  };
});

export function loadKnowledgePackageV4(): Promise<KnowledgePackageDataset> {
  return knowledgePackageCache.load();
}

export {
  CLAIMS,
  CLAIMS_BY_ID,
  DECKS,
  DECKS_BY_ID,
  MANIFEST_V4,
  SOLAR_MODEL_V4,
  SOURCES,
  SOURCES_BY_ID,
  TRADITIONS,
  TRADITIONS_BY_ID,
  V42_DYNAMIC_SYNTHESIS_RULES,
  getInterpretationV4,
  getSpreadsV4Cache,
  loadBaseInterpretationsV4,
  loadCardsV4,
  loadCardsV4Array,
  loadCardsV4ById,
  loadCorrespondences,
  loadCourtRankProfiles,
  loadCourtRanksByName,
  loadExpansionModule,
  loadInterpretationsV4,
  loadNumerologyProfiles,
  loadPsychologyProfiles,
  loadSpreadsV4,
  loadSpreadsV4ById,
  loadSupplementV41,
  loadSymbolElements,
  loadSynthesisRulesV4,
  loadV42CombinationRecords,
  loadV42CorrespondenceRecords,
  loadV42ModuleStats,
  loadV42PsychologyRecords,
  loadV42SymbolRecords,
  loadV42ThematicRecords,
  makeLocalizedV4,
  migrateLegacyReadings,
  resolveCardIdToV4,
  resolveLocalizedV4,
  toLegacyRuntimeSpread,
  toSimpleLocalizedText,
};
