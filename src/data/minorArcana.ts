import { LIBRARY_CARDS } from './tarotLibrary';
import type { TarotCard } from '../domain/types';

export const MINOR_ARCANA: TarotCard[] = LIBRARY_CARDS.filter(
  (card) => card.arcanaType === 'minor'
);
