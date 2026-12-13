import type { ReadingRecord } from '../../domain/types';
import type { CardIdV4, MinorRankV4, SuitV4 } from '../../domain/types/knowledge';

const MAJOR_CANONICAL_IDS = [
  'major-00-fool',
  'major-01-magician',
  'major-02-high-priestess',
  'major-03-empress',
  'major-04-emperor',
  'major-05-hierophant',
  'major-06-lovers',
  'major-07-chariot',
  'major-08-strength',
  'major-09-hermit',
  'major-10-wheel-of-fortune',
  'major-11-justice',
  'major-12-hanged-man',
  'major-13-death',
  'major-14-temperance',
  'major-15-devil',
  'major-16-tower',
  'major-17-star',
  'major-18-moon',
  'major-19-sun',
  'major-20-judgement',
  'major-21-world',
] as const;

const SUITS: readonly SuitV4[] = ['wands', 'cups', 'swords', 'pentacles'];

const MINOR_RANKS: readonly { num2: string; rank: MinorRankV4 }[] = [
  { num2: '01', rank: 'ace' },
  { num2: '02', rank: 'two' },
  { num2: '03', rank: 'three' },
  { num2: '04', rank: 'four' },
  { num2: '05', rank: 'five' },
  { num2: '06', rank: 'six' },
  { num2: '07', rank: 'seven' },
  { num2: '08', rank: 'eight' },
  { num2: '09', rank: 'nine' },
  { num2: '10', rank: 'ten' },
  { num2: '11', rank: 'page' },
  { num2: '12', rank: 'knight' },
  { num2: '13', rank: 'queen' },
  { num2: '14', rank: 'king' },
];

export interface CardIdResolution {
  canonicalJsonId: string;
  v4Id: CardIdV4;
}

const CANONICAL_SET = new Set<string>();
const CARD_ID_MAP: Record<string, CardIdResolution> = {};

MAJOR_CANONICAL_IDS.forEach((canonicalJsonId, index) => {
  const v4Id = canonicalJsonId.replace(/-/g, '_') as CardIdV4;
  const entry: CardIdResolution = { canonicalJsonId, v4Id };
  CANONICAL_SET.add(canonicalJsonId);
  CARD_ID_MAP[canonicalJsonId] = entry;
  CARD_ID_MAP[`major-${index}`] = entry;
  CARD_ID_MAP[v4Id] = entry;
});

for (const suit of SUITS) {
  for (const { num2, rank } of MINOR_RANKS) {
    const canonicalJsonId = `${suit}-${num2}-${rank}`;
    const v4Id = `minor_${suit}_${num2}_${rank}` as CardIdV4;
    const entry: CardIdResolution = { canonicalJsonId, v4Id };
    CANONICAL_SET.add(canonicalJsonId);
    CARD_ID_MAP[canonicalJsonId] = entry;
    CARD_ID_MAP[`${suit}-${rank}`] = entry;
    CARD_ID_MAP[v4Id] = entry;
  }
}

export function isCanonicalCardId(cardId: string): boolean {
  return CANONICAL_SET.has(cardId);
}

export function resolveLegacyCardIdSync(cardId: string): CardIdResolution | undefined {
  return CARD_ID_MAP[cardId];
}

export function needsLegacyReadingMigration(readings: readonly ReadingRecord[]): boolean {
  for (const reading of readings) {
    if (!reading.traditionId) {
      return true;
    }
    for (const card of reading.cards) {
      if (!CANONICAL_SET.has(card.cardId)) {
        return true;
      }
    }
  }
  return false;
}
