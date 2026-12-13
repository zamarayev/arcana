import type { TarotCard } from '../domain/types';
import { createAsyncCache } from './knowledge/asyncCache';
import { loadTarotLibrary } from './tarotLibrary';

export interface LoadedCardsCatalog {
  allCards: TarotCard[];
  cardsById: Record<string, TarotCard>;
}

const cardsCatalogCache = createAsyncCache<LoadedCardsCatalog>(async () => {
  const { cards } = await loadTarotLibrary();
  const allCards = [...cards].sort((a, b) => a.sortOrder - b.sortOrder);

  const cardEntries: Array<[string, TarotCard]> = [];
  for (const card of allCards) {
    cardEntries.push([card.id, card]);
    if (card.legacyId && card.legacyId !== card.id) {
      cardEntries.push([card.legacyId, card]);
    }
  }

  return {
    allCards,
    cardsById: Object.fromEntries(cardEntries),
  };
});

export async function loadCardsCatalog(): Promise<LoadedCardsCatalog> {
  return cardsCatalogCache.load();
}

export async function loadAllCards(): Promise<TarotCard[]> {
  return (await cardsCatalogCache.load()).allCards;
}

export async function loadCardsById(): Promise<Record<string, TarotCard>> {
  return (await cardsCatalogCache.load()).cardsById;
}

export function getLoadedCardsCatalogIfCached(): LoadedCardsCatalog | undefined {
  return cardsCatalogCache.getIfLoaded();
}

export function getCardsCatalogCache() {
  return cardsCatalogCache;
}
