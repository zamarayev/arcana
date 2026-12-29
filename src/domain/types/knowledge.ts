export type Bcp47Locale = 'ru' | 'uk' | 'en';

export type TranslationStatus = 'draft' | 'review' | 'approved';

export interface TranslationEntry {
  text: string;
  status: TranslationStatus;
}

export interface LocalizedTextV4 {
  originalLocale: Bcp47Locale;
  originalText: string;
  translations: Partial<Record<Bcp47Locale, TranslationEntry>>;
}

export type TraditionId =
  | 'rws'
  | 'golden_dawn'
  | 'marseille'
  | 'thoth'
  | 'etteilla'
  | 'french_occult'
  | 'jungian_lens'
  | 'arcana_editorial';

export type BaseInterpretationSystem = 'arcana_editorial' | 'rws';

export type AdditionalTraditionId =
  | 'golden_dawn'
  | 'marseille'
  | 'thoth'
  | 'etteilla'
  | 'french_occult'
  | 'jungian_lens';

export type InterpretationDisplayMode = 'primary' | 'comparison' | 'additional_only';

/** Global public interpretation system selection; independent from legacy additional-tradition display. */
export type InterpretationSystemMode = 'arcana' | 'rws' | 'comparison';

export type InterpretationCompleteness =
  | 'full'
  | 'partial'
  | 'missing'
  | 'unsupported_reversal';

export type SuitV4 = 'wands' | 'cups' | 'swords' | 'pentacles';

export type MinorRankV4 =
  | 'ace'
  | 'two'
  | 'three'
  | 'four'
  | 'five'
  | 'six'
  | 'seven'
  | 'eight'
  | 'nine'
  | 'ten'
  | 'page'
  | 'knight'
  | 'queen'
  | 'king';

export type CourtRankV4 = 'Page' | 'Knight' | 'Queen' | 'King';

export type CardIdV4 = `major_${string}` | `minor_${SuitV4}_${string}`;

interface TarotCardV4Base {
  id: CardIdV4;
  slug: string;
  sortOrder: number;
  name: LocalizedTextV4;
  element: 'fire' | 'water' | 'air' | 'earth';
  keywordsUpright: Record<'ru' | 'uk', string[]> & Partial<Record<'en', string[]>>;
  keywordsReversed: Record<'ru' | 'uk', string[]> & Partial<Record<'en', string[]>>;
  defaultDeckId: string;
}

export interface MajorCardV4 extends TarotCardV4Base {
  arcanaType: 'major';
  number: number; // 0..21
  romanNumeral: string;
  suit?: never;
  rank?: never;
}

export interface MinorCardV4 extends TarotCardV4Base {
  arcanaType: 'minor';
  suit: SuitV4;
  rank: MinorRankV4;
  number: number; // 1..14
  romanNumeral?: never;
}

export type TarotCardV4 = MajorCardV4 | MinorCardV4;

export type TraditionDataKind =
  | 'interpretation'
  | 'correspondences'
  | 'symbolism'
  | 'psychology';

export interface Tradition {
  id: TraditionId;
  role: 'base' | 'additional';
  name: LocalizedTextV4;
  category: 'historical_tarot' | 'esoteric_order' | 'psychological_lens' | 'editorial_system';
  historicalPeriod: string;
  supportsReversed: boolean;
  isPsychologicalLens: boolean;
  description: LocalizedTextV4;
  differenceFromBase: LocalizedTextV4;
  distinguishingNotes: LocalizedTextV4;
  availableDataKinds: TraditionDataKind[];
  limitations: LocalizedTextV4;
  sourceRefs: string[];
}

export type InterpretationContextKey =
  | 'general'
  | 'love'
  | 'career'
  | 'finance'
  | 'family'
  | 'friendship'
  | 'self_discovery'
  | 'creativity'
  | 'wellbeing'
  | 'spirituality'
  | 'choices'
  | 'advice';

export interface Interpretation {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  orientation: 'upright' | 'reversed';
  meaning: LocalizedTextV4;
  light: LocalizedTextV4;
  shadow: LocalizedTextV4;
  motivation: LocalizedTextV4;
  fears: LocalizedTextV4;
  needs: LocalizedTextV4;
  resources: LocalizedTextV4;
  limitations: LocalizedTextV4;
  behavior: LocalizedTextV4;
  advice: LocalizedTextV4;
  warning: LocalizedTextV4;
  reflectionQuestions: LocalizedTextV4[];
  possibleActions: LocalizedTextV4[];
  contexts: Partial<Record<InterpretationContextKey, LocalizedTextV4>>;
  claimRefs: string[];
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
  contextProvenance?: Partial<Record<InterpretationContextKey, RecordProvenanceV42>>;
}

export type SymbolCategory =
  | 'character'
  | 'animal'
  | 'plant'
  | 'object'
  | 'color'
  | 'gesture'
  | 'pose'
  | 'gaze'
  | 'clothing'
  | 'architecture'
  | 'landscape'
  | 'background'
  | 'composition'
  | 'number'
  | 'geometric_symbol';

export type SymbolScope = 'deck_specific' | 'tradition_general' | 'editorial_general';

export interface SymbolElementBase {
  id: string;
  cardId: CardIdV4;
  category: SymbolCategory;
  visualObservation: LocalizedTextV4;
  interpretation: LocalizedTextV4;
  traditionId?: TraditionId;
  claimRefs: string[];
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
}

export interface DeckSpecificSymbolElement extends SymbolElementBase {
  scope: 'deck_specific';
  deckId: string;
}

export interface GeneralSymbolElement extends SymbolElementBase {
  scope: 'tradition_general' | 'editorial_general';
  deckId?: string;
}

export type SymbolElement = DeckSpecificSymbolElement | GeneralSymbolElement;

export interface PsychologyProfile {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  archetypes: LocalizedTextV4[];
  innerConflicts: LocalizedTextV4;
  motivation: LocalizedTextV4;
  fears: LocalizedTextV4;
  needs: LocalizedTextV4;
  defenseStrategies: LocalizedTextV4;
  shadow: LocalizedTextV4;
  resources: LocalizedTextV4;
  development: LocalizedTextV4;
  reflectionQuestions: LocalizedTextV4[];
  epistemicNote: LocalizedTextV4;
  claimRefs: string[];
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
}

export interface CorrespondenceBase {
  id: string;
  cardId: CardIdV4;
  traditionId: TraditionId;
  notes?: LocalizedTextV4;
  claimRefs: string[];
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
}

export interface HebrewLetterValue extends CorrespondenceBase {
  kind: 'hebrew_letter';
  letterName: string;
  hebrewChar: string;
  gematria?: number;
}

export interface TreeOfLifePathValue extends CorrespondenceBase {
  kind: 'tree_of_life_path';
  pathNumber: number; // 11..32
  fromSephirah: string;
  toSephirah: string;
  label: string;
}

export interface SephirahValue extends CorrespondenceBase {
  kind: 'sephirah';
  sephirahNumber: number; // 1..10
  sephirahName: string;
}

export interface AstrologicalDecanValue extends CorrespondenceBase {
  kind: 'astrological_decan';
  sign: string;
  decanIndex: 1 | 2 | 3;
  rulerPlanet: string;
  degreeRange: string;
}

export interface PlanetaryValue extends CorrespondenceBase {
  kind: 'planetary';
  planet: string;
}

export interface ZodiacValue extends CorrespondenceBase {
  kind: 'zodiac';
  sign: string;
}

export interface ElementalValue extends CorrespondenceBase {
  kind: 'elemental';
  element: 'fire' | 'water' | 'air' | 'earth';
}

export interface NumerologicalValue extends CorrespondenceBase {
  kind: 'numerological';
  numberValue: number;
  reductionValue: number;
}

export type Correspondence =
  | HebrewLetterValue
  | TreeOfLifePathValue
  | SephirahValue
  | AstrologicalDecanValue
  | PlanetaryValue
  | ZodiacValue
  | ElementalValue
  | NumerologicalValue;

export type NumerologyTargetType =
  | 'card'
  | 'number'
  | 'suit'
  | 'court_rank'
  | 'sequence'
  | 'pattern';

export type NumerologySystem =
  | 'historical_kabbalistic'
  | 'general_numerology'
  | 'arcana_editorial';

export interface NumerologyProfile {
  id: string;
  targetType: NumerologyTargetType;
  targetRef: string;
  system: NumerologySystem;
  numberValue?: number;
  reduction?: {
    formula: string;
    reducedTo: number;
  };
  cycle?: {
    cycleName: string;
    stage: number;
    totalStages: number;
  };
  archetype: LocalizedTextV4;
  meaning: LocalizedTextV4;
  claimRefs: string[];
}

export interface CourtRankProfile {
  id: string;
  rank: CourtRankV4;
  suit?: SuitV4;
  archetype: LocalizedTextV4;
  maturityLevel: 'initiatory' | 'active_expressive' | 'receptive_mastery' | 'executive_stewardship';
  behaviorStyle: LocalizedTextV4;
  strengths: LocalizedTextV4;
  shadowPatterns: LocalizedTextV4;
  elementalAssociations: LocalizedTextV4;
  asPerson: LocalizedTextV4;
  asEvent: LocalizedTextV4;
  asAdvice: LocalizedTextV4;
  claimRefs: string[];
}

export type SourceType =
  | 'historical_book'
  | 'esoteric_treatise'
  | 'psychological_work'
  | 'editorial_document'
  | 'dataset_module';

export interface Source {
  id: string;
  author?: string;
  title: string;
  year?: number;
  publisher?: string;
  edition?: string;
  page?: string;
  section?: string;
  url?: string;
  doi?: string;
  sourceType: SourceType;
  license: string;
  accessedAt?: string;
}

export type ClaimOrigin =
  | 'primary_source'
  | 'secondary_source'
  | 'academic_research'
  | 'traditional_attribution'
  | 'editorial_interpretation'
  | 'unverified_hypothesis';

export type ClaimConfidence = 'high' | 'medium' | 'low' | 'unverified';

export type EditorialStatusV42 = 'draft' | 'review' | 'approved' | 'rejected';

export interface RecordProvenanceV42 {
  sourceRefs: string[];
  origin: ClaimOrigin;
  confidence: ClaimConfidence;
  editorialStatus: EditorialStatusV42;
  pageOrSection?: string;
}

export interface Claim {
  id: string;
  entityRef: string;
  claimType:
    | 'correspondence'
    | 'symbolism'
    | 'interpretation'
    | 'psychology'
    | 'numerology'
    | 'methodology'
    | 'asset_provenance';
  origin: ClaimOrigin;
  traditionId: TraditionId;
  statement: LocalizedTextV4;
  confidence: ClaimConfidence;
  sourceRefs: string[];
}

export interface Deck {
  id: string;
  name: LocalizedTextV4;
  traditionId: TraditionId;
  creator: string;
  year?: number;
  license: string;
  description: LocalizedTextV4;
}

export type SpreadCategoryV4 =
  | 'universal'
  | 'love'
  | 'career'
  | 'finance'
  | 'family'
  | 'friendship'
  | 'creativity'
  | 'self_discovery'
  | 'psychology'
  | 'spirituality'
  | 'choices'
  | 'life_changes'
  | 'wellbeing';

export type PositionRelationshipType =
  | 'reinforces'
  | 'contrasts'
  | 'challenges'
  | 'bridges'
  | 'leads_to'
  | 'mirrors'
  | 'contextualizes';

export interface SpreadPositionV4 {
  id: string;
  key: string;
  role: string;
  drawingOrder: number;
  name: LocalizedTextV4;
  description: LocalizedTextV4;
  promptGuide?: LocalizedTextV4;
}

export interface PositionRelationship {
  id: string;
  fromPositionId: string;
  toPositionId: string;
  relationshipType: PositionRelationshipType;
  description: LocalizedTextV4;
}

export type ReversalPolicy = 'allowed' | 'upright_only' | 'user_preference';

export interface SpreadV4 {
  id: string;
  slug: string;
  version: string;
  name: LocalizedTextV4;
  description: LocalizedTextV4;
  category: SpreadCategoryV4;
  secondaryCategories?: SpreadCategoryV4[];
  purpose: LocalizedTextV4;
  cardCount: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  positions: SpreadPositionV4[];
  relationships: PositionRelationship[];
  drawingOrder: number[];
  reversalPolicy: ReversalPolicy;
  allowsReversed: boolean;
  interpretationMethod: LocalizedTextV4;
  recommendedQuestions: LocalizedTextV4[];
  timeHorizon: 'day' | 'week' | 'month' | 'year' | 'situational' | 'open';
  limitations: LocalizedTextV4;
  sourceRefs: string[];
  supportedPeriods: Array<'day' | 'week' | 'month' | 'year'>;
  supportedContexts: Array<'situation' | 'solar'>;
}

export interface SolarModel {
  id: string;
  version: string;
  name: LocalizedTextV4;
  description: LocalizedTextV4;
  disclaimer: LocalizedTextV4;
  cycleDefinition: 'birthday_to_birthday_personal_year';
  requiresBirthTimeOrPlace: false;
  cardCount: 13;
  positions: SpreadPositionV4[];
  relationships: PositionRelationship[];
  synthesisRulesSummary: LocalizedTextV4;
  claimRefs: string[];
}

export type SynthesisAstOperator =
  | 'and'
  | 'or'
  | 'not'
  | 'eq'
  | 'neq'
  | 'gte'
  | 'lte'
  | 'gt'
  | 'lt'
  | 'in'
  | 'contains_card'
  | 'has_pair';

export type SynthesisAstField =
  | 'cardCount'
  | 'majorCount'
  | 'minorCount'
  | 'reversedCount'
  | 'uprightCount'
  | 'fireCount'
  | 'waterCount'
  | 'airCount'
  | 'earthCount'
  | 'missingElementCount'
  | 'courtCount'
  | 'repeatedRankMax'
  | 'hasSequentialNumbers'
  | 'context'
  | 'traditionId'
  | 'cards'
  | 'suitsPresentCount';

export interface SynthesisLogicalNode {
  op: 'and' | 'or';
  args: SynthesisAstNode[];
}

export interface SynthesisNotNode {
  op: 'not';
  arg: SynthesisAstNode;
}

export interface SynthesisCompareNode {
  op: 'eq' | 'neq' | 'gte' | 'lte' | 'gt' | 'lt' | 'in';
  field: SynthesisAstField;
  value: string | number | boolean | Array<string | number>;
}

export interface SynthesisCardPredicateNode {
  op: 'contains_card';
  cardId: string;
  orientation?: 'upright' | 'reversed';
}

export interface SynthesisPairPredicateNode {
  op: 'has_pair';
  cardA: string;
  cardB: string;
}

export type SynthesisAstNode =
  | SynthesisLogicalNode
  | SynthesisNotNode
  | SynthesisCompareNode
  | SynthesisCardPredicateNode
  | SynthesisPairPredicateNode;

export type SynthesisInteractionType =
  | 'reinforcement'
  | 'contradiction'
  | 'obstacle'
  | 'development'
  | 'cause_effect'
  | 'inner_conflict'
  | 'resource_limitation'
  | 'transition'
  | 'compensation'
  | 'complement';

export interface SynthesisRule {
  id: string;
  kind: 'dynamic_rule' | 'curated_combination';
  interactionType: SynthesisInteractionType;
  priority: number;
  applicableTraditions: TraditionId[] | 'all';
  applicableContexts: InterpretationContextKey[] | 'all';
  condition: SynthesisAstNode;
  theme: LocalizedTextV4;
  explanation: LocalizedTextV4;
  advice: LocalizedTextV4;
  claimRefs: string[];
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
}

export interface KnowledgePackageModuleManifest {
  id: string;
  path: string;
  version: string;
  required: boolean;
  recordCount?: number;
  checksum?: string;
}

export interface KnowledgePackageManifest {
  packageId: string;
  packageVersion: string;
  schemaVersion: string;
  name: string;
  description: string;
  supportedLocales: Bcp47Locale[];
  createdAt: string;
  updatedAt: string;
  modules: KnowledgePackageModuleManifest[];
}

export interface LegacyIdMapping {
  legacyId: string;
  v4Id: CardIdV4;
  sourceSystem: 'arcana_v1_ts' | 'tarot_library_json_v1';
  notes?: string;
}

export interface MigrationIssue {
  id: string;
  severity: 'info' | 'warning' | 'error';
  entityType: 'reading' | 'card' | 'spread' | 'settings';
  legacyId: string;
  message: string;
  resolution: string;
}
