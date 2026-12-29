import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationCompleteness,
  InterpretationDisplayMode,
  InterpretationSystemMode,
  RecordProvenanceV42,
  SynthesisInteractionType,
  TraditionId,
} from './types/knowledge';

export type Locale = 'ru' | 'uk' | 'en';

export type LocalizedText = {
  ru: string;
  uk: string;
  en?: string;
};

export type ArcanaType = 'major' | 'minor';

export type TarotSuit = 'wands' | 'cups' | 'swords' | 'pentacles';

export type CardOrientation = 'upright' | 'reversed';

export type DailyCategorySlug =
  | 'general'
  | 'love'
  | 'finance'
  | 'career'
  | 'family'
  | 'self_discovery'
  | 'friendship'
  | 'creativity'
  | 'wellbeing'
  | 'spirituality'
  | 'choices';

export type SpreadCategorySlug =
  | 'love'
  | 'career'
  | 'finance'
  | 'family'
  | 'self'
  | 'general'
  | 'friendship'
  | 'creativity'
  | 'psychology'
  | 'spirituality'
  | 'choices'
  | 'life_changes'
  | 'wellbeing';

export type SpreadPeriod = 'day' | 'week' | 'month' | 'year';

export type SpreadContext = 'situation' | 'solar';

export type ReadingScenario = 'self';

export interface SpreadCategory {
  id: string;
  slug: SpreadCategorySlug;
  sortOrder: number;
  name: LocalizedText;
  description: LocalizedText;
}

export interface SpreadPosition {
  id: string;
  key: string;
  sortOrder: number;
  name: LocalizedText;
  description: LocalizedText;
}

export interface Spread {
  id: string;
  slug: string;
  version: string;
  categorySlugs: SpreadCategorySlug[];
  supportedPeriods: SpreadPeriod[];
  supportedContexts: SpreadContext[];
  scenario: ReadingScenario;
  cardCount: number;
  allowReversed: boolean;
  name: LocalizedText;
  shortDescription: LocalizedText;
  purpose: LocalizedText;
  methodology: LocalizedText;
  sourceAttribution: string;
  positions: SpreadPosition[];
}

export interface DailyReadingConfig {
  id: string;
  version: string;
  cardCount: number;
  allowReversed: boolean;
  name: LocalizedText;
  description: LocalizedText;
  instruction: LocalizedText;
  positions: SpreadPosition[];
}

export interface SolarMethodConfig {
  id: string;
  version: string;
  cardCount: number;
  allowReversed: boolean;
  name: LocalizedText;
  description: LocalizedText;
  disclaimer: LocalizedText;
  centralPosition: SpreadPosition;
  monthPositions: SpreadPosition[];
}

export type Feb29Policy = 'march-1' | 'feb-28';

export interface SolarMonthPeriod {
  monthIndex: number; // 1..12
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  positionKey: string;
}

export interface SolarCycle {
  methodVersion: string;
  birthMonth: number;
  birthDay: number;
  feb29Policy: Feb29Policy;
  cycleStart: string;
  cycleEnd: string;
  months: SolarMonthPeriod[];
}

export type TarotElement = 'Огонь' | 'Вода' | 'Воздух' | 'Земля';

export interface TarotCardMeaningContexts {
  love: LocalizedText;
  career: LocalizedText;
  finance: LocalizedText;
  self: LocalizedText;
}

export interface TarotCardUprightBlock {
  general: LocalizedText;
  love: LocalizedText;
  career: LocalizedText;
  finance: LocalizedText;
  advice: LocalizedText;
}

export interface TarotCardReversedBlock {
  general: LocalizedText;
  love: LocalizedText;
  career: LocalizedText;
  finance: LocalizedText;
  warning: LocalizedText;
}

export interface TarotCard {
  id: string;
  legacyId?: string;
  slug: string;
  arcanaType: ArcanaType;
  suit?: TarotSuit;
  rank: string;
  number: number; // 0..21 for major, 1..14 for minor
  romanNumeral?: string;
  sortOrder: number;
  elementKey: TarotElement;
  element: LocalizedText;
  astrology?: LocalizedText;
  name: LocalizedText;
  keywords: Record<Locale, string[]>;
  reversedKeywords: Record<Locale, string[]>;
  shortSummary: LocalizedText;
  uprightMeaning: LocalizedText;
  reversedMeaning: LocalizedText;
  uprightDetails: TarotCardUprightBlock;
  reversedDetails: TarotCardReversedBlock;
  symbolism: LocalizedText;
  contexts: TarotCardMeaningContexts;
  sourceAttribution: string;
  license: string;
}

export interface MatchedCardCombination {
  ruleId?: string;
  traditionId?: TraditionId;
  traditionName?: LocalizedText;
  cards: [string, string];
  cardNames: [LocalizedText, LocalizedText];
  positionOrders: [number, number];
  interactionType?: SynthesisInteractionType;
  theme: LocalizedText;
  meaning: LocalizedText;
  provenance?: RecordProvenanceV42;
}

export interface ElementInteractionInsight {
  elements: [TarotElement, TarotElement];
  elementsLocalized: [LocalizedText, LocalizedText];
  synergy: 'high' | 'tension' | 'moderate';
  text: LocalizedText;
}

export interface OrientationInteractionInsight {
  pair: string;
  positionOrders: [number, number];
  text: LocalizedText;
}

export interface ReadingSynthesis {
  keyCombinations: MatchedCardCombination[];
  additionalCombinations?: MatchedCardCombination[];
  arcanaRule: {
    kind: 'major + major' | 'major + minor' | 'minor + minor';
    majorCount: number;
    minorCount: number;
    text: LocalizedText;
  };
  elementInteractions: ElementInteractionInsight[];
  dominantElement?: {
    key: TarotElement;
    label: LocalizedText;
    count: number;
  };
  orientationInteractions: OrientationInteractionInsight[];
  elementalBalances?: {
    counts: Record<'fire' | 'water' | 'air' | 'earth', number>;
    missingElements: Array<'fire' | 'water' | 'air' | 'earth'>;
    dignityNotes: LocalizedText[];
  };
  majorArcanaRatioBand?: {
    band: '0' | '1-2' | '3+';
    explanation: LocalizedText;
  };
  dynamicInsights?: Array<{
    ruleId: string;
    interactionType: string;
    theme: LocalizedText;
    explanation: LocalizedText;
    advice: LocalizedText;
  }>;
  aiSynthesisPrompt?: LocalizedText;
  summary: LocalizedText;
}

export type ReadingKind = 'spread' | 'daily' | 'solar';

export type SyncStatus = 'local-only' | 'pending' | 'synced' | 'error';

export interface InterpretationConfigSnapshot {
  /** Optional for compatibility with historical reading snapshots. */
  interpretationSystemMode?: InterpretationSystemMode;
  baseInterpretationSystem: BaseInterpretationSystem;
  enabledAdditionalTraditions: AdditionalTraditionId[];
  interpretationDisplayMode: InterpretationDisplayMode;
  standaloneTraditionId?: AdditionalTraditionId;
}

export interface DrawnCardRecord {
  positionId: string;
  positionKey: string;
  positionName: LocalizedText;
  positionDescription: LocalizedText;
  cardId: string;
  cardName: LocalizedText;
  orientation: CardOrientation;
  revealOrder: number;
  interpretationSnapshot: LocalizedText;
  interpretationSnapshots?: Record<string, LocalizedText>;
  interpretationStatuses?: Record<string, InterpretationCompleteness>;
  dateRangeLabel?: string; // Used for Solar personal months
}

export interface ReadingRecord {
  id: string;
  kind: ReadingKind;
  spreadId: string;
  spreadVersion: string;
  spreadName: LocalizedText;
  selectedPeriod?: SpreadPeriod | SpreadContext;
  dailyCategory?: DailyCategorySlug;
  localDate?: string;
  traditionId?: string;
  interpretationConfig?: InterpretationConfigSnapshot;
  question?: string;
  cards: DrawnCardRecord[];
  synthesisSnapshot?: ReadingSynthesis;
  /** Independent ARCANA and RWS synthesis snapshots for public comparison readings. */
  synthesisSnapshots?: Partial<Record<'arcana_editorial' | 'rws', ReadingSynthesis>>;
  note: string;
  tags: string[];
  isFavorite: boolean;
  solarCycle?: SolarCycle;
  createdAt: string;
  updatedAt: string;
  revision: number;
  syncStatus: SyncStatus;
  deletedAt?: string;
}

export interface SyncOperation {
  id: string;
  entityType: 'reading' | 'settings';
  entityId: string;
  operation: 'upsert' | 'delete';
  revision: number;
  status: 'pending' | 'sending' | 'synced' | 'failed';
  attempts: number;
  createdAt: string;
  lastError?: string;
}

export interface UserSettings {
  locale: Locale;
  displayName: string;
  birthMonth?: number;
  birthDay?: number;
  feb29Policy: Feb29Policy;
  allowReversedCards: boolean;
  interpretationSystemMode?: InterpretationSystemMode;
  baseInterpretationSystem: BaseInterpretationSystem;
  enabledAdditionalTraditions: AdditionalTraditionId[];
  interpretationDisplayMode: InterpretationDisplayMode;
  standaloneTraditionId?: AdditionalTraditionId;
  preferredTradition?: string;
  soundEnabled?: boolean;
  syncEnabled: boolean;
  lastSyncedAt?: string;
}

export type ProductCategorySlug = 'decks' | 'cloths' | 'candles' | 'journals';

export interface ShopProduct {
  id: string;
  slug: string;
  category: ProductCategorySlug;
  priceAmount: number;
  currency: 'UAH' | 'EUR';
  imageUrl: string;
  name: LocalizedText;
  description: LocalizedText;
  sellerName: LocalizedText;
  sellerLocation: LocalizedText;
  externalUrl?: string;
  contactLabel?: LocalizedText;
  isDemoItem?: boolean;
}
