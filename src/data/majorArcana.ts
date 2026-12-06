import { LIBRARY_CARDS } from './tarotLibrary';
import type { TarotCard } from '../domain/types';

export const MAJOR_ARCANA: TarotCard[] = LIBRARY_CARDS.filter(
  (card) => card.arcanaType === 'major'
);
