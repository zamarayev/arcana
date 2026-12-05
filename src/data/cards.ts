import { MAJOR_ARCANA } from './majorArcana';
import { MINOR_ARCANA } from './minorArcana';
import type { TarotCard } from '../domain/types';

export const ALL_CARDS: TarotCard[] = [...MAJOR_ARCANA, ...MINOR_ARCANA].sort(
  (a, b) => a.sortOrder - b.sortOrder
);

export const CARDS_BY_ID: Record<string, TarotCard> = Object.fromEntries(
  ALL_CARDS.map((card) => [card.id, card])
);
