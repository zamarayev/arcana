import { getInterpretation, resolveText } from '../adapters/knowledgeAdapter';
import type {
  CardOrientation,
  LocalizedText,
  SpreadCategorySlug,
  TarotCard,
} from './types';
import type { InterpretationContextKey, TraditionId } from './types/knowledge';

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

function resolveV4ContextKey(
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[]
): InterpretationContextKey {
  const normalized = (contextKey ?? '').toLowerCase();
  const candidates: InterpretationContextKey[] = [
    'love',
    'career',
    'finance',
    'family',
    'friendship',
    'self_discovery',
    'creativity',
    'wellbeing',
    'spirituality',
    'choices',
  ];
  for (const cand of candidates) {
    if (normalized.includes(cand)) return cand;
  }
  const sphere = resolveSphereKey(contextKey, spreadCategories);
  if (sphere) return sphere;
  return 'general';
}

const SPHERE_PREFIX: Record<SphereKey, LocalizedText> = {
  love: {
    ru: 'В отношениях',
    uk: 'У стосунках',
    en: 'In relationships',
  },
  career: {
    ru: 'В работе и делах',
    uk: 'У роботі та справах',
    en: 'In work & career',
  },
  finance: {
    ru: 'В финансах',
    uk: 'У фінансах',
    en: 'In finances',
  },
};

export function getCardInterpretation(
  card: TarotCard,
  orientation: CardOrientation,
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[],
  traditionId: TraditionId = 'arcana_editorial'
): LocalizedText {
  const sphere = resolveSphereKey(contextKey, spreadCategories);
  const v4Context = resolveV4ContextKey(contextKey, spreadCategories);
  const v4Data = getInterpretation({
    cardId: card.id,
    traditionId,
    orientation,
    context: v4Context,
  });

  if (traditionId !== 'arcana_editorial' && v4Data.interpretation) {
    const meaningRu = resolveText(v4Data.interpretation.meaning, 'ru').text;
    const meaningUk = resolveText(v4Data.interpretation.meaning, 'uk').text;
    const meaningEn = resolveText(v4Data.interpretation.meaning, 'en').text;
    const adviceRu = resolveText(v4Data.interpretation.advice, 'ru').text;
    const adviceUk = resolveText(v4Data.interpretation.advice, 'uk').text;
    const adviceEn = resolveText(v4Data.interpretation.advice, 'en').text;
    const noteRu = v4Data.reversalUnsupported
      ? ' (Примечание: выбранная традиция не использует перевёрнутые карты; приведено прямое значение.)'
      : '';
    const noteUk = v4Data.reversalUnsupported
      ? ' (Примітка: обрана традиція не використовує перевернуті карти; наведено пряме значення.)'
      : '';
    const noteEn = v4Data.reversalUnsupported
      ? ' (Note: selected tradition omits card reversals; showing upright interpretation.)'
      : '';

    return {
      ru: `${meaningRu}${noteRu} Совет: ${adviceRu}`,
      uk: `${meaningUk}${noteUk} Порада: ${adviceUk}`,
      en: `${meaningEn}${noteEn} Guidance: ${adviceEn}`,
    };
  }

  const enCore = v4Data.interpretation
    ? `${resolveText(v4Data.interpretation.meaning, 'en').text} Guidance: ${resolveText(v4Data.interpretation.advice, 'en').text}`
    : `${card.name.en ?? card.name.ru}: ${card.shortSummary.ru}`;

  if (orientation === 'upright') {
    const block = card.uprightDetails;
    const sphereRu = sphere ? ` ${SPHERE_PREFIX[sphere].ru}: ${block[sphere].ru}` : '';
    const sphereUk = sphere ? ` ${SPHERE_PREFIX[sphere].uk}: ${block[sphere].uk}` : '';

    return {
      ru: `${block.general.ru}${sphereRu} Совет карты: ${block.advice.ru}`,
      uk: `${block.general.uk}${sphereUk} Порада карти: ${block.advice.uk}`,
      en: enCore,
    };
  }

  const block = card.reversedDetails;
  const sphereRu = sphere ? ` ${SPHERE_PREFIX[sphere].ru}: ${block[sphere].ru}` : '';
  const sphereUk = sphere ? ` ${SPHERE_PREFIX[sphere].uk}: ${block[sphere].uk}` : '';

  return {
    ru: `${block.general.ru}${sphereRu} Предупреждение: ${block.warning.ru}`,
    uk: `${block.general.uk}${sphereUk} Застереження: ${block.warning.uk}`,
    en: enCore,
  };
}
