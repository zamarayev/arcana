import type { TarotCard } from '../domain/types';
import { loadAllCards } from './cards';

export async function loadMajorArcana(): Promise<TarotCard[]> {
  const cards = await loadAllCards();
  return cards.filter((card) => card.arcanaType === 'major');
}
