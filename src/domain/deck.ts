import type {
  CardOrientation,
  LocalizedText,
  SpreadCategorySlug,
  TarotCard,
} from './types';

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

type SphereKey = 'love' | 'career' | 'finance';

function resolveSphereKey(
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[]
): SphereKey | null {
  const normalized = (contextKey ?? '').toLowerCase();
  if (
    normalized.includes('love') ||
    normalized.includes('relation') ||
    normalized.includes('partner') ||
    normalized.includes('family')
  ) {
    return 'love';
  }
  if (normalized.includes('career') || normalized.includes('work')) {
    return 'career';
  }
  if (normalized.includes('finance') || normalized.includes('money')) {
    return 'finance';
  }

  if (spreadCategories && spreadCategories.length > 0) {
    if (spreadCategories.includes('love') || spreadCategories.includes('family')) {
      return 'love';
    }
    if (spreadCategories.includes('career')) {
      return 'career';
    }
    if (spreadCategories.includes('finance')) {
      return 'finance';
    }
  }

  return null;
}

const SPHERE_PREFIX: Record<SphereKey, LocalizedText> = {
  love: {
    ru: 'В отношениях',
    uk: 'У стосунках',
  },
  career: {
    ru: 'В работе и делах',
    uk: 'У роботі та справах',
  },
  finance: {
    ru: 'В финансах',
    uk: 'У фінансах',
  },
};

export function getCardInterpretation(
  card: TarotCard,
  orientation: CardOrientation,
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[]
): LocalizedText {
  const sphere = resolveSphereKey(contextKey, spreadCategories);

  if (orientation === 'upright') {
    const block = card.uprightDetails;
    const sphereRu = sphere ? ` ${SPHERE_PREFIX[sphere].ru}: ${block[sphere].ru}` : '';
    const sphereUk = sphere ? ` ${SPHERE_PREFIX[sphere].uk}: ${block[sphere].uk}` : '';

    return {
      ru: `${block.general.ru}${sphereRu} Совет карты: ${block.advice.ru}`,
      uk: `${block.general.uk}${sphereUk} Порада карти: ${block.advice.uk}`,
    };
  }

  const block = card.reversedDetails;
  const sphereRu = sphere ? ` ${SPHERE_PREFIX[sphere].ru}: ${block[sphere].ru}` : '';
  const sphereUk = sphere ? ` ${SPHERE_PREFIX[sphere].uk}: ${block[sphere].uk}` : '';

  return {
    ru: `${block.general.ru}${sphereRu} Предупреждение: ${block.warning.ru}`,
    uk: `${block.general.uk}${sphereUk} Застереження: ${block.warning.uk}`,
  };
}
