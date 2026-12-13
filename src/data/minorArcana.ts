import type { TarotCard } from '../domain/types';
import { loadAllCards } from './cards';

export async function loadMinorArcana(): Promise<TarotCard[]> {
  const cards = await loadAllCards();
  return cards.filter((card) => card.arcanaType === 'minor');
}
