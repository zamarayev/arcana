import rawExpansionMd from '../../../public/assets/aistudio/ARCANA_Module_Data_8415bd0e.md?raw';

export interface ExpansionSpreadPosition {
  index: number;
  role: string;
  name: { ru: string; uk: string; en?: string };
  promptGuide?: { ru: string; uk: string; en?: string };
}

export interface ExpansionSpreadEntry {
  id: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  cardCount: number;
  allowsReversed: boolean;
  name: { ru: string; uk: string; en?: string };
  description: { ru: string; uk: string; en?: string };
  positions: ExpansionSpreadPosition[];
}

export interface ExpansionNumerologyEntry {
  archetype: { ru: string; uk: string };
  meaning: { ru: string; uk: string };
}

export interface ExpansionCourtRankEntry {
  asPerson: { ru: string; uk: string };
  asEvent: { ru: string; uk: string };
  asAdvice: { ru: string; uk: string };
}

export interface ExpansionMajorEsotericEntry {
  id: string;
  hebrewLetter: string;
  treeOfLifePath: string;
  jungianArchetype: { ru: string; uk: string };
  shadowAspect: { ru: string; uk: string };
  timing: { ru: string; uk: string };
}

export interface ExpansionSpreadAnalysisRules {
  elementalDignities: { ru: string[]; uk: string[] };
  majorArcanaRatio: { ru: string[]; uk: string[] };
  aiSynthesisPromptTemplate: { ru: string; uk: string };
}

export interface TarotExpansionModuleShape {
  meta: {
    project: string;
    module: string;
    version: string;
    compatibleWith: string;
    languages: string[];
  };
  spreads: ExpansionSpreadEntry[];
  deepInterpretationLayers: {
    numerology: Record<string, ExpansionNumerologyEntry>;
    courtCardsMatrix: {
      description: { ru: string; uk: string };
      ranks: Record<'Page' | 'Knight' | 'Queen' | 'King', ExpansionCourtRankEntry>;
    };
    majorArcanaEsoteric: ExpansionMajorEsotericEntry[];
    spreadAnalysisRules: ExpansionSpreadAnalysisRules;
  };
}

export const EXPANSION_MODULE = JSON.parse(rawExpansionMd) as TarotExpansionModuleShape;

export const EXPANSION_META = EXPANSION_MODULE.meta;
export const EXPANSION_SPREADS = EXPANSION_MODULE.spreads;
export const EXPANSION_NUMEROLOGY = EXPANSION_MODULE.deepInterpretationLayers.numerology;
export const EXPANSION_COURT_MATRIX = EXPANSION_MODULE.deepInterpretationLayers.courtCardsMatrix;
export const EXPANSION_MAJOR_ESOTERIC = EXPANSION_MODULE.deepInterpretationLayers.majorArcanaEsoteric;
export const EXPANSION_ANALYSIS_RULES = EXPANSION_MODULE.deepInterpretationLayers.spreadAnalysisRules;

export const MAJOR_ESOTERIC_BY_JSON_ID: Record<string, ExpansionMajorEsotericEntry> =
  Object.fromEntries(EXPANSION_MAJOR_ESOTERIC.map((entry) => [entry.id, entry]));
