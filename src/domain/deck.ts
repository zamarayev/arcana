import {
  getInterpretation,
  getTradition,
  resolveText,
  type ResolvedInterpretationResult,
} from '../adapters/knowledgeAdapter';
import type {
  CardOrientation,
  InterpretationConfigSnapshot,
  LocalizedText,
  SpreadCategorySlug,
  TarotCard,
} from './types';
import type {
  Correspondence,
  InterpretationCompleteness,
  InterpretationContextKey,
  TraditionId,
} from './types/knowledge';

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

function formatCorrespondenceBrief(corr: Correspondence, locale: 'ru' | 'uk' | 'en'): string {
  switch (corr.kind) {
    case 'hebrew_letter':
      return locale === 'uk'
        ? `Літера івриту: ${corr.letterName} (${corr.hebrewChar})`
        : locale === 'en'
          ? `Hebrew Letter: ${corr.letterName} (${corr.hebrewChar})`
          : `Буква иврита: ${corr.letterName} (${corr.hebrewChar})`;
    case 'tree_of_life_path':
      return locale === 'uk'
        ? `Шлях на Дереві Життя: ${corr.label}`
        : locale === 'en'
          ? `Tree of Life Path: ${corr.label}`
          : `Путь на Древе Жизни: ${corr.label}`;
    case 'sephirah':
      return locale === 'uk'
        ? `Сефіра: ${corr.sephirahNumber} · ${corr.sephirahName}`
        : locale === 'en'
          ? `Sephirah: ${corr.sephirahNumber} · ${corr.sephirahName}`
          : `Сефира: ${corr.sephirahNumber} · ${corr.sephirahName}`;
    case 'astrological_decan':
      return locale === 'uk'
        ? `Астрологічний декан: ${corr.sign} (${corr.rulerPlanet}, ${corr.degreeRange})`
        : locale === 'en'
          ? `Astrological Decan: ${corr.sign} (${corr.rulerPlanet}, ${corr.degreeRange})`
          : `Астрологический декан: ${corr.sign} (${corr.rulerPlanet}, ${corr.degreeRange})`;
    case 'elemental':
      return locale === 'uk'
        ? `Стихія: ${corr.element}`
        : locale === 'en'
          ? `Element: ${corr.element}`
          : `Стихия: ${corr.element}`;
    default:
      return '';
  }
}

function buildPartialAuxText(res: ResolvedInterpretationResult): LocalizedText {
  const tradNameRu = resolveText(res.tradition.name, 'ru').text;
  const tradNameUk = resolveText(res.tradition.name, 'uk').text;
  const tradNameEn = resolveText(res.tradition.name, 'en').text;

  const symRu = res.symbolism
    .map((s) => `${resolveText(s.visualObservation, 'ru').text} — ${resolveText(s.interpretation, 'ru').text}`)
    .filter(Boolean);
  const symUk = res.symbolism
    .map((s) => `${resolveText(s.visualObservation, 'uk').text} — ${resolveText(s.interpretation, 'uk').text}`)
    .filter(Boolean);
  const symEn = res.symbolism
    .map((s) => `${resolveText(s.visualObservation, 'en').text} — ${resolveText(s.interpretation, 'en').text}`)
    .filter(Boolean);

  const corrRu = res.correspondences.map((c) => formatCorrespondenceBrief(c, 'ru')).filter(Boolean);
  const corrUk = res.correspondences.map((c) => formatCorrespondenceBrief(c, 'uk')).filter(Boolean);
  const corrEn = res.correspondences.map((c) => formatCorrespondenceBrief(c, 'en')).filter(Boolean);

  return {
    ru: [
      `Частичные данные (${tradNameRu}): отдельного текста трактовки пока нет, доступны только аутентичные соответствия и символика.`,
      ...symRu,
      ...corrRu,
    ].join(' '),
    uk: [
      `Часткові дані (${tradNameUk}): окремого тексту тлумачення поки немає, доступні лише автентичні відповідності та символіка.`,
      ...symUk,
      ...corrUk,
    ].join(' '),
    en: [
      `Partial data (${tradNameEn}): standalone prose reading is not yet filled; verified correspondences and symbolism are listed below.`,
      ...symEn,
      ...corrEn,
    ].join(' '),
  };
}

export function buildHonestUnavailableText(
  traditionId: TraditionId,
  status: 'missing' | 'unsupported_reversal'
): LocalizedText {
  const tradition = getTradition(traditionId) ?? getTradition('arcana_editorial')!;
  const tradRu = resolveText(tradition.name, 'ru').text;
  const tradUk = resolveText(tradition.name, 'uk').text;
  const tradEn = resolveText(tradition.name, 'en').text;

  if (status === 'unsupported_reversal') {
    return {
      ru: `Не поддерживается этой системой (${tradRu}): традиция в классическом виде не использует перевёрнутые карты.`,
      uk: `Не підтримується цією системою (${tradUk}): традиція у класичному вигляді не використовує перевернуті карти.`,
      en: `Not supported by this system (${tradEn}): this tradition classically omits reversed card meanings.`,
    };
  }

  return {
    ru: `Нет данных для этой карты в системе «${tradRu}». Подмена текстом другой традиции не выполняется.`,
    uk: `Немає даних для цієї карти в системі «${tradUk}». Підміна текстом іншої традиції не виконується.`,
    en: `No data available for this card in ${tradEn}. Text from another tradition is never substituted.`,
  };
}

export interface CardInterpretationEntry {
  traditionId: TraditionId;
  status: InterpretationCompleteness;
  text: LocalizedText;
}

function resolveGenuineEnglish(
  v4Value: Parameters<typeof resolveText>[0],
  legacyEn?: string
): string | undefined {
  if (v4Value) {
    const resolved = resolveText(v4Value, 'en');
    if (resolved.localeUsed === 'en' && !resolved.isFallback && resolved.text.trim().length > 0) {
      return resolved.text;
    }
  }
  if (legacyEn && legacyEn.trim().length > 0) {
    return legacyEn.trim();
  }
  return undefined;
}

export function buildEditorialEnglishFallback(
  card: TarotCard,
  orientation: CardOrientation
): string {
  const cardNameEn = card.name.en ?? card.slug;
  const elementEn = card.element.en ?? '';
  const orientationEn = orientation === 'upright' ? 'upright' : 'reversed';
  const keywordsList =
    orientation === 'upright' ? card.keywords.en : card.reversedKeywords.en;
  const cuePart =
    keywordsList && keywordsList.length > 0 ? ` Focus cues: ${keywordsList.join(', ')}.` : '';
  const metaLabel = elementEn ? `${elementEn}, ${orientationEn}` : orientationEn;

  return `${cardNameEn} (${metaLabel}). Full ARCANA editorial prose is not yet available in English (authored in RU/UK).${cuePart}`;
}

export async function getCardInterpretationEntry(
  card: TarotCard,
  orientation: CardOrientation,
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[],
  traditionId: TraditionId = 'arcana_editorial'
): Promise<CardInterpretationEntry> {
  const sphere = resolveSphereKey(contextKey, spreadCategories);
  const v4Context = resolveV4ContextKey(contextKey, spreadCategories);
  const v4Data = await getInterpretation({
    cardId: card.id,
    traditionId,
    orientation,
    context: v4Context,
  });

  if (traditionId === 'arcana_editorial') {
    const interp = v4Data.interpretation;
    const enMeaning = resolveGenuineEnglish(
      interp?.meaning,
      orientation === 'upright' ? card.uprightDetails.general.en : card.reversedDetails.general.en
    );
    const enGuidance = resolveGenuineEnglish(
      orientation === 'upright' ? interp?.advice : interp?.warning,
      orientation === 'upright' ? card.uprightDetails.advice.en : card.reversedDetails.warning.en
    );
    const enSphere =
      sphere && interp?.contexts?.[sphere]
        ? resolveGenuineEnglish(
            interp.contexts[sphere],
            orientation === 'upright'
              ? card.uprightDetails[sphere].en
              : card.reversedDetails[sphere].en
          )
        : undefined;

    const enCore = enMeaning
      ? [
          enMeaning,
          sphere && enSphere ? `${SPHERE_PREFIX[sphere].en}: ${enSphere}` : '',
          enGuidance
            ? `${orientation === 'upright' ? 'Guidance' : 'Caution'}: ${enGuidance}`
            : '',
        ]
          .filter(Boolean)
          .join(' ')
      : buildEditorialEnglishFallback(card, orientation);

    const block = orientation === 'upright' ? card.uprightDetails : card.reversedDetails;
    const v4GeneralRu = interp ? resolveText(interp.meaning, 'ru').text : '';
    const v4GeneralUk = interp ? resolveText(interp.meaning, 'uk').text : '';
    const generalRu = v4GeneralRu || block.general.ru;
    const generalUk = v4GeneralUk || block.general.uk;

    const sphereRuText = sphere
      ? (interp?.contexts[sphere] ? resolveText(interp.contexts[sphere], 'ru').text : '') ||
        block[sphere].ru
      : '';
    const sphereUkText = sphere
      ? (interp?.contexts[sphere] ? resolveText(interp.contexts[sphere], 'uk').text : '') ||
        block[sphere].uk
      : '';

    const sphereRu = sphere && sphereRuText ? ` ${SPHERE_PREFIX[sphere].ru}: ${sphereRuText}` : '';
    const sphereUk = sphere && sphereUkText ? ` ${SPHERE_PREFIX[sphere].uk}: ${sphereUkText}` : '';

    if (orientation === 'upright') {
      const adviceRu =
        (interp ? resolveText(interp.advice, 'ru').text : '') || card.uprightDetails.advice.ru;
      const adviceUk =
        (interp ? resolveText(interp.advice, 'uk').text : '') || card.uprightDetails.advice.uk;

      return {
        traditionId,
        status: v4Data.status,
        text: {
          ru: `${generalRu}${sphereRu} Совет карты: ${adviceRu}`,
          uk: `${generalUk}${sphereUk} Порада карти: ${adviceUk}`,
          en: enCore,
        },
      };
    }

    const warningRu =
      (interp ? resolveText(interp.warning, 'ru').text : '') || card.reversedDetails.warning.ru;
    const warningUk =
      (interp ? resolveText(interp.warning, 'uk').text : '') || card.reversedDetails.warning.uk;

    return {
      traditionId,
      status: v4Data.status,
      text: {
        ru: `${generalRu}${sphereRu} Предупреждение: ${warningRu}`,
        uk: `${generalUk}${sphereUk} Застереження: ${warningUk}`,
        en: enCore,
      },
    };
  }

  if (v4Data.status === 'unsupported_reversal') {
    return {
      traditionId,
      status: 'unsupported_reversal',
      text: buildHonestUnavailableText(traditionId, 'unsupported_reversal'),
    };
  }

  if (v4Data.interpretation) {
    const meaningRu = resolveText(v4Data.interpretation.meaning, 'ru').text;
    const meaningUk = resolveText(v4Data.interpretation.meaning, 'uk').text;
    const meaningEnRes = resolveText(v4Data.interpretation.meaning, 'en');
    const meaningEn =
      meaningEnRes.localeUsed === 'en' && !meaningEnRes.isFallback
        ? meaningEnRes.text
        : buildEditorialEnglishFallback(card, orientation);
    const adviceRu = resolveText(v4Data.interpretation.advice, 'ru').text;
    const adviceUk = resolveText(v4Data.interpretation.advice, 'uk').text;
    const adviceEnRes = resolveText(v4Data.interpretation.advice, 'en');
    const adviceEn =
      adviceEnRes.localeUsed === 'en' && !adviceEnRes.isFallback ? adviceEnRes.text : '';

    return {
      traditionId,
      status: v4Data.status,
      text: {
        ru: adviceRu ? `${meaningRu} Совет: ${adviceRu}` : meaningRu,
        uk: adviceUk ? `${meaningUk} Порада: ${adviceUk}` : meaningUk,
        en: adviceEn ? `${meaningEn} Guidance: ${adviceEn}` : meaningEn,
      },
    };
  }

  if (v4Data.status === 'partial') {
    return {
      traditionId,
      status: 'partial',
      text: buildPartialAuxText(v4Data),
    };
  }

  return {
    traditionId,
    status: 'missing',
    text: buildHonestUnavailableText(traditionId, 'missing'),
  };
}

export async function getCardInterpretation(
  card: TarotCard,
  orientation: CardOrientation,
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[],
  traditionId: TraditionId = 'arcana_editorial'
): Promise<LocalizedText> {
  const entry = await getCardInterpretationEntry(
    card,
    orientation,
    contextKey,
    spreadCategories,
    traditionId
  );
  return entry.text;
}

export async function buildCardInterpretationSnapshots(
  card: TarotCard,
  orientation: CardOrientation,
  config: InterpretationConfigSnapshot,
  contextKey?: string,
  spreadCategories?: SpreadCategorySlug[]
): Promise<{
  interpretationSnapshot: LocalizedText;
  interpretationSnapshots: Record<string, LocalizedText>;
  interpretationStatuses: Record<string, InterpretationCompleteness>;
}> {
  const traditionIds = new Set<TraditionId>(
    config.interpretationSystemMode === 'comparison'
      ? ['arcana_editorial', 'rws']
      : (config.interpretationSystemMode === 'rws' || config.interpretationSystemMode === 'arcana') && config.interpretationDisplayMode !== 'comparison'
        ? [config.interpretationSystemMode === 'rws' ? 'rws' : 'arcana_editorial']
        : [config.baseInterpretationSystem, ...config.enabledAdditionalTraditions]
  );
  if (config.standaloneTraditionId) {
    traditionIds.add(config.standaloneTraditionId);
  }

  const resolvedEntries = await Promise.all(
    Array.from(traditionIds).map((tid) =>
      getCardInterpretationEntry(
        card,
        orientation,
        contextKey,
        spreadCategories,
        tid
      )
    )
  );

  const interpretationSnapshots: Record<string, LocalizedText> = {};
  const interpretationStatuses: Record<string, InterpretationCompleteness> = {};

  for (const entry of resolvedEntries) {
    interpretationSnapshots[entry.traditionId] = entry.text;
    interpretationStatuses[entry.traditionId] = entry.status;
  }

  const primaryKey: TraditionId =
    config.interpretationDisplayMode === 'additional_only' && config.standaloneTraditionId
      ? config.standaloneTraditionId
      : config.interpretationSystemMode === 'rws'
        ? 'rws'
        : config.interpretationSystemMode === 'arcana' || config.interpretationSystemMode === 'comparison'
          ? 'arcana_editorial'
          : config.baseInterpretationSystem;

  const interpretationSnapshot: LocalizedText =
    interpretationSnapshots[primaryKey] ??
    interpretationSnapshots[config.baseInterpretationSystem] ??
    buildHonestUnavailableText(primaryKey, 'missing');

  return {
    interpretationSnapshot,
    interpretationSnapshots,
    interpretationStatuses,
  };
}
