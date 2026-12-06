import { LIBRARY_CARDS } from './tarotLibrary';
import type { TarotCard } from '../domain/types';

export const ALL_CARDS: TarotCard[] = [...LIBRARY_CARDS].sort(
  (a, b) => a.sortOrder - b.sortOrder
);

const cardEntries: Array<[string, TarotCard]> = [];
for (const card of ALL_CARDS) {
  cardEntries.push([card.id, card]);
  if (card.legacyId && card.legacyId !== card.id) {
    cardEntries.push([card.legacyId, card]);
  }
}

export const CARDS_BY_ID: Record<string, TarotCard> = Object.fromEntries(cardEntries);
