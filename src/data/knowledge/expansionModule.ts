import { createAsyncCache } from './asyncCache';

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

export interface LoadedExpansionModule {
  raw: TarotExpansionModuleShape;
  meta: TarotExpansionModuleShape['meta'];
  spreads: ExpansionSpreadEntry[];
  numerology: Record<string, ExpansionNumerologyEntry>;
  courtMatrix: TarotExpansionModuleShape['deepInterpretationLayers']['courtCardsMatrix'];
  majorEsoteric: ExpansionMajorEsotericEntry[];
  majorEsotericByJsonId: Record<string, ExpansionMajorEsotericEntry>;
  analysisRules: ExpansionSpreadAnalysisRules;
}

const expansionModuleCache = createAsyncCache<LoadedExpansionModule>(async () => {
  const mod = await import('../../../public/assets/aistudio/ARCANA_Module_Data_8415bd0e.md?raw');
  const rawMd = typeof mod.default === 'string' ? mod.default : String(mod);
  const parsed = JSON.parse(rawMd) as TarotExpansionModuleShape;
  const majorEsoteric = parsed.deepInterpretationLayers.majorArcanaEsoteric;

  return {
    raw: parsed,
    meta: parsed.meta,
    spreads: parsed.spreads,
    numerology: parsed.deepInterpretationLayers.numerology,
    courtMatrix: parsed.deepInterpretationLayers.courtCardsMatrix,
    majorEsoteric,
    majorEsotericByJsonId: Object.fromEntries(majorEsoteric.map((entry) => [entry.id, entry])),
    analysisRules: parsed.deepInterpretationLayers.spreadAnalysisRules,
  };
});

export function loadExpansionModule(): Promise<LoadedExpansionModule> {
  return expansionModuleCache.load();
}
