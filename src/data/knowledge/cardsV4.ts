import rawLibrary from '../../../public/assets/aistudio/tarot-library-arcana_dfde446d.json';
import type {
  CardIdV4,
  LegacyIdMapping,
  MajorCardV4,
  MigrationIssue,
  MinorCardV4,
  MinorRankV4,
  SuitV4,
  TarotCardV4,
} from '../../domain/types/knowledge';
import type { ReadingRecord } from '../../domain/types';
import { makeLocalizedV4 } from './localization';

interface RawLibraryCard {
  id: string;
  number: number;
  arcana: 'major' | 'minor';
  suit: SuitV4 | null;
  rank: string;
  element: 'Огонь' | 'Вода' | 'Воздух' | 'Земля';
  astrology: string | null;
  name: { ru: string; uk: string; en: string };
  keywords: {
    upright: { ru: string[]; uk: string[] };
    reversed: { ru: string[]; uk: string[] };
  };
}

const ELEMENT_MAP: Record<RawLibraryCard['element'], 'fire' | 'water' | 'air' | 'earth'> = {
  Огонь: 'fire',
  Вода: 'water',
  Воздух: 'air',
  Земля: 'earth',
};

const RANK_SLUG_MAP: Record<string, { rank: MinorRankV4; legacySlug: string; number: number }> = {
  '1': { rank: 'ace', legacySlug: 'ace', number: 1 },
  '2': { rank: 'two', legacySlug: 'two', number: 2 },
  '3': { rank: 'three', legacySlug: 'three', number: 3 },
  '4': { rank: 'four', legacySlug: 'four', number: 4 },
  '5': { rank: 'five', legacySlug: 'five', number: 5 },
  '6': { rank: 'six', legacySlug: 'six', number: 6 },
  '7': { rank: 'seven', legacySlug: 'seven', number: 7 },
  '8': { rank: 'eight', legacySlug: 'eight', number: 8 },
  '9': { rank: 'nine', legacySlug: 'nine', number: 9 },
  '10': { rank: 'ten', legacySlug: 'ten', number: 10 },
  Page: { rank: 'page', legacySlug: 'page', number: 11 },
  Knight: { rank: 'knight', legacySlug: 'knight', number: 12 },
  Queen: { rank: 'queen', legacySlug: 'queen', number: 13 },
  King: { rank: 'king', legacySlug: 'king', number: 14 },
};

const ROMAN_MAJOR: Record<number, string> = {
  0: '0',
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
  11: 'XI',
  12: 'XII',
  13: 'XIII',
  14: 'XIV',
  15: 'XV',
  16: 'XVI',
  17: 'XVII',
  18: 'XVIII',
  19: 'XIX',
  20: 'XX',
  21: 'XXI',
};

const rawCards = (rawLibrary as { cards: RawLibraryCard[] }).cards;

const builtCards: TarotCardV4[] = [];
const builtMappings: LegacyIdMapping[] = [];
const jsonIdToV4: Record<string, CardIdV4> = {};
const v4ToJsonId: Record<CardIdV4, string> = {} as Record<CardIdV4, string>;

for (const raw of rawCards) {
  if (raw.arcana === 'major') {
    const v4Id = raw.id.replace(/-/g, '_') as CardIdV4;
    const majorCard: MajorCardV4 = {
      id: v4Id,
      slug: raw.id,
      arcanaType: 'major',
      number: raw.number,
      romanNumeral: ROMAN_MAJOR[raw.number] ?? String(raw.number),
      sortOrder: raw.number,
      element: ELEMENT_MAP[raw.element],
      name: makeLocalizedV4(
        { ru: raw.name.ru, uk: raw.name.uk, en: raw.name.en },
        { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }
      ),
      keywordsUpright: {
        ru: raw.keywords.upright.ru,
        uk: raw.keywords.upright.uk,
      },
      keywordsReversed: {
        ru: raw.keywords.reversed.ru,
        uk: raw.keywords.reversed.uk,
      },
      defaultDeckId: 'deck_arcana_rws',
    };
    builtCards.push(majorCard);
    jsonIdToV4[raw.id] = v4Id;
    v4ToJsonId[v4Id] = raw.id;

    builtMappings.push(
      {
        legacyId: raw.id,
        v4Id,
        sourceSystem: 'tarot_library_json_v1',
      },
      {
        legacyId: `major-${raw.number}`,
        v4Id,
        sourceSystem: 'arcana_v1_ts',
      }
    );
  } else {
    const suit = (raw.suit ?? 'wands') as SuitV4;
    const rankMeta = RANK_SLUG_MAP[raw.rank];
    const rank = rankMeta?.rank ?? 'ace';
    const num = rankMeta?.number ?? 1;
    const padded = String(num).padStart(2, '0');
    const v4Id = `minor_${suit}_${padded}_${rank}` as CardIdV4;
    const minorCard: MinorCardV4 = {
      id: v4Id,
      slug: raw.id,
      arcanaType: 'minor',
      suit,
      rank,
      number: num,
      sortOrder: raw.number,
      element: ELEMENT_MAP[raw.element],
      name: makeLocalizedV4(
        { ru: raw.name.ru, uk: raw.name.uk, en: raw.name.en },
        { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }
      ),
      keywordsUpright: {
        ru: raw.keywords.upright.ru,
        uk: raw.keywords.upright.uk,
      },
      keywordsReversed: {
        ru: raw.keywords.reversed.ru,
        uk: raw.keywords.reversed.uk,
      },
      defaultDeckId: 'deck_arcana_rws',
    };
    builtCards.push(minorCard);
    jsonIdToV4[raw.id] = v4Id;
    v4ToJsonId[v4Id] = raw.id;

    builtMappings.push(
      {
        legacyId: raw.id,
        v4Id,
        sourceSystem: 'tarot_library_json_v1',
      },
      {
        legacyId: `${suit}-${rankMeta?.legacySlug ?? rank}`,
        v4Id,
        sourceSystem: 'arcana_v1_ts',
      }
    );
  }
}

export const CARDS_V4: TarotCardV4[] = builtCards;
export const LEGACY_ID_MAPPINGS: LegacyIdMapping[] = builtMappings;
export const CARDS_V4_BY_ID: Record<string, TarotCardV4> = Object.fromEntries(
  CARDS_V4.map((c) => [c.id, c])
);
export const JSON_ID_TO_V4_ID: Record<string, CardIdV4> = jsonIdToV4;
export const V4_ID_TO_JSON_ID: Record<CardIdV4, string> = v4ToJsonId;

const LEGACY_LOOKUP: Record<string, CardIdV4> = Object.fromEntries(
  LEGACY_ID_MAPPINGS.map((m) => [m.legacyId, m.v4Id])
);

export function resolveCardIdToV4(cardId: string): CardIdV4 | undefined {
  if (CARDS_V4_BY_ID[cardId]) {
    return cardId as CardIdV4;
  }
  return LEGACY_LOOKUP[cardId];
}

export function migrateLegacyReadings(readings: ReadingRecord[]): {
  migrated: ReadingRecord[];
  issues: MigrationIssue[];
} {
  const issues: MigrationIssue[] = [];
  const migrated = readings.map((reading) => {
    let changed = false;
    const nextCards = reading.cards.map((card) => {
      const resolved = resolveCardIdToV4(card.cardId);
      if (!resolved) {
        issues.push({
          id: `mig-${reading.id}-${card.cardId}`,
          severity: 'warning',
          entityType: 'reading',
          legacyId: card.cardId,
          message: `Unmapped legacy cardId "${card.cardId}" in reading "${reading.id}"`,
          resolution: 'Preserved original cardId in snapshot without dropping record.',
        });
        return card;
      }
      // Keep canonical json ID for runtime UI compatibility while recording mapping cleanly
      const canonicalJsonId = V4_ID_TO_JSON_ID[resolved];
      if (card.cardId !== canonicalJsonId) {
        changed = true;
        issues.push({
          id: `mig-${reading.id}-${card.cardId}-ok`,
          severity: 'info',
          entityType: 'reading',
          legacyId: card.cardId,
          message: `Mapped legacy cardId "${card.cardId}" -> "${canonicalJsonId}" (v4: "${resolved}")`,
          resolution: 'Migrated in-place while retaining interpretationSnapshot.',
        });
        return { ...card, cardId: canonicalJsonId };
      }
      return card;
    });

    if (!changed && reading.traditionId) return reading;
    return {
      ...reading,
      traditionId: reading.traditionId ?? 'arcana_editorial',
      cards: nextCards,
    };
  });

  return { migrated, issues };
}
