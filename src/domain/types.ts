export type Locale = 'ru' | 'uk';

export type LocalizedText = Record<Locale, string>;

export type ArcanaType = 'major' | 'minor';

export type TarotSuit = 'wands' | 'cups' | 'swords' | 'pentacles';

export type CardOrientation = 'upright' | 'reversed';

export type SpreadCategorySlug =
  | 'love'
  | 'career'
  | 'finance'
  | 'family'
  | 'self'
  | 'general';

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

export interface TarotCardMeaningContexts {
  love: LocalizedText;
  career: LocalizedText;
  finance: LocalizedText;
  self: LocalizedText;
}

export interface TarotCard {
  id: string;
  slug: string;
  arcanaType: ArcanaType;
  suit?: TarotSuit;
  number: number; // 0..21 for major, 1..14 for minor
  romanNumeral?: string;
  sortOrder: number;
  name: LocalizedText;
  keywords: Record<Locale, string[]>;
  shortSummary: LocalizedText;
  uprightMeaning: LocalizedText;
  reversedMeaning: LocalizedText;
  symbolism: LocalizedText;
  contexts: TarotCardMeaningContexts;
  sourceAttribution: string;
  license: string;
}

export type ReadingKind = 'spread' | 'daily' | 'solar';

export type SyncStatus = 'local-only' | 'pending' | 'synced' | 'error';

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
  dateRangeLabel?: string; // Used for Solar personal months
}

export interface ReadingRecord {
  id: string;
  kind: ReadingKind;
  spreadId: string;
  spreadVersion: string;
  spreadName: LocalizedText;
  selectedPeriod?: SpreadPeriod | SpreadContext;
  question?: string;
  cards: DrawnCardRecord[];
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
  externalUrl: string;
  contactLabel: LocalizedText;
}
