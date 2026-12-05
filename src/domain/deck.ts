import type { CardOrientation, TarotCard } from './types';

export interface ShuffledDrawItem {
  card: TarotCard;
  orientation: CardOrientation;
}

export function shuffleCards(cards: TarotCard[], allowReversed: boolean): ShuffledDrawItem[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy.map((card) => ({
    card,
    orientation: allowReversed && Math.random() < 0.3 ? 'reversed' : 'upright',
  }));
}

export function getCardInterpretation(
  card: TarotCard,
  orientation: CardOrientation,
  contextKey?: string
): { ru: string; uk: string } {
  const base = orientation === 'upright' ? card.uprightMeaning : card.reversedMeaning;

  if (!contextKey) {
    return base;
  }

  const normalized = contextKey.toLowerCase();
  if (normalized.includes('love') || normalized.includes('relation') || normalized.includes('partner')) {
    return {
      ru: `${base.ru} В контексте отношений: ${card.contexts.love.ru}`,
      uk: `${base.uk} У контексті стосунків: ${card.contexts.love.uk}`,
    };
  }
  if (normalized.includes('career') || normalized.includes('work')) {
    return {
      ru: `${base.ru} В карьере и делах: ${card.contexts.career.ru}`,
      uk: `${base.uk} У кар'єрі та справах: ${card.contexts.career.uk}`,
    };
  }
  if (normalized.includes('finance') || normalized.includes('money')) {
    return {
      ru: `${base.ru} В финансовой сфере: ${card.contexts.finance.ru}`,
      uk: `${base.uk} У фінансовій сфері: ${card.contexts.finance.uk}`,
    };
  }

  return base;
}
