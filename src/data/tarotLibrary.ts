import type {
  LocalizedText,
  TarotCard,
  TarotElement,
  TarotSuit,
} from '../domain/types';
import { createAsyncCache } from './knowledge/asyncCache';

export interface RawLibraryCard {
  id: string;
  number: number;
  arcana: 'major' | 'minor';
  suit: TarotSuit | null;
  rank: string;
  element: TarotElement;
  astrology: string | null;
  name: { ru: string; uk: string; en: string };
  keywords: {
    upright: { ru: string[]; uk: string[] };
    reversed: { ru: string[]; uk: string[] };
  };
  symbolism: LocalizedText;
  upright: {
    general: LocalizedText;
    love: LocalizedText;
    career: LocalizedText;
    finance: LocalizedText;
    advice: LocalizedText;
  };
  reversed: {
    general: LocalizedText;
    love: LocalizedText;
    career: LocalizedText;
    finance: LocalizedText;
    warning: LocalizedText;
  };
}

export interface RawKeyCombination {
  cards: [string, string];
  theme: LocalizedText;
  meaning: LocalizedText;
}

export interface RawSynthesisRules {
  description: LocalizedText;
  arcana_interactions: Array<{
    pair: 'major + major' | 'major + minor' | 'minor + minor';
    rule: LocalizedText;
  }>;
  element_interactions: Array<{
    elements: [TarotElement, TarotElement];
    synergy: 'high' | 'tension' | 'moderate';
    ru: string;
    uk: string;
  }>;
  orientation_interactions: Record<
    'upright + upright' | 'upright + reversed' | 'reversed + upright' | 'reversed + reversed',
    LocalizedText
  >;
}

export interface RawLibraryShape {
  meta: {
    project: string;
    tradition: string;
    version: string;
    totalCards: number;
    languages: string[];
    spheres: string[];
  };
  suits: Record<
    TarotSuit,
    {
      ru: string;
      uk: string;
      en: string;
      element: TarotElement;
      sphere: string;
    }
  >;
  cards: RawLibraryCard[];
  keyCombinations: RawKeyCombination[];
  synthesisRules: RawSynthesisRules;
}

export interface LoadedTarotLibrary {
  meta: RawLibraryShape['meta'];
  suits: RawLibraryShape['suits'];
  cards: TarotCard[];
  keyCombinations: RawKeyCombination[];
  synthesisRules: RawSynthesisRules;
}

export const ELEMENT_LABELS: Record<TarotElement, LocalizedText> = {
  Огонь: { ru: 'Огонь', uk: 'Вогонь', en: 'Fire' },
  Вода: { ru: 'Вода', uk: 'Вода', en: 'Water' },
  Воздух: { ru: 'Воздух', uk: 'Повітря', en: 'Air' },
  Земля: { ru: 'Земля', uk: 'Земля', en: 'Earth' },
};

const ASTROLOGY_UK_MAP: Record<string, string> = {
  'Водолей / Уран': 'Водолій / Уран',
  'Близнецы / Дева': 'Близнюки / Діва',
  'Луна / Рак': 'Місяць / Рак',
  'Телец / Весы': 'Телець / Терези',
  Овен: 'Овен',
  Телец: 'Телець',
  Близнецы: 'Близнюки',
  Рак: 'Рак',
  Лев: 'Лев',
  Дева: 'Діва',
  'Юпитер / Стрелец': 'Юпітер / Стрілець',
  Весы: 'Терези',
  'Рыбы / Нептун': 'Риби / Нептун',
  Скорпион: 'Скорпіон',
  Стрелец: 'Стрілець',
  Козерог: 'Козоріг',
  'Марс / Овен': 'Марс / Овен',
  Водолей: 'Водолій',
  Рыбы: 'Риби',
  'Солнце / Лев': 'Сонце / Лев',
  'Плутон / Скорпион': 'Плутон / Скорпіон',
  'Сатурн / Козерог': 'Сатурн / Козоріг',
};

const ASTROLOGY_EN_MAP: Record<string, string> = {
  'Водолей / Уран': 'Aquarius / Uranus',
  'Близнецы / Дева': 'Gemini / Virgo',
  'Луна / Рак': 'Moon / Cancer',
  'Телец / Весы': 'Taurus / Libra',
  Овен: 'Aries',
  Телец: 'Taurus',
  Близнецы: 'Gemini',
  Рак: 'Cancer',
  Лев: 'Leo',
  Дева: 'Virgo',
  'Юпитер / Стрелец': 'Jupiter / Sagittarius',
  Весы: 'Libra',
  'Рыбы / Нептун': 'Pisces / Neptune',
  Скорпион: 'Scorpio',
  Стрелец: 'Sagittarius',
  Козерог: 'Capricorn',
  'Марс / Овен': 'Mars / Aries',
  Водолей: 'Aquarius',
  Рыбы: 'Pisces',
  'Солнце / Лев': 'Sun / Leo',
  'Плутон / Скорпион': 'Pluto / Scorpio',
  'Сатурн / Козерог': 'Saturn / Capricorn',
};

const ROMAN_MAJOR: Record<number, string> = {
  0: '0',
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
  11: 'XI',
  12: 'XII',
  13: 'XIII',
  14: 'XIV',
  15: 'XV',
  16: 'XVI',
  17: 'XVII',
  18: 'XVIII',
  19: 'XIX',
  20: 'XX',
  21: 'XXI',
};

const RANK_TO_LEGACY_SLUG: Record<string, string> = {
  '1': 'ace',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  Page: 'page',
  Knight: 'knight',
  Queen: 'queen',
  King: 'king',
};

const RANK_TO_NUMBER: Record<string, number> = {
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  Page: 11,
  Knight: 12,
  Queen: 13,
  King: 14,
};

const LICENSE_LABEL = 'Public Domain (символика) · CC BY-SA 4.0 (тексты ARCANA)';

const ELEMENT_CODE_LABELS: Record<string, LocalizedText> = {
  fire: { ru: 'Огонь', uk: 'Вогонь', en: 'Fire' },
  water: { ru: 'Вода', uk: 'Вода', en: 'Water' },
  air: { ru: 'Воздух', uk: 'Повітря', en: 'Air' },
  earth: { ru: 'Земля', uk: 'Земля', en: 'Earth' },
};

const EN_TO_RU_ASTRO: Record<string, string> = {
  Sun: 'Солнце',
  Moon: 'Луна',
  Mercury: 'Меркурий',
  Venus: 'Венера',
  Mars: 'Марс',
  Jupiter: 'Юпитер',
  Saturn: 'Сатурн',
  Uranus: 'Уран',
  Neptune: 'Нептун',
  Pluto: 'Плутон',
  Aries: 'Овен',
  Taurus: 'Телец',
  Gemini: 'Близнецы',
  Cancer: 'Рак',
  Leo: 'Лев',
  Virgo: 'Дева',
  Libra: 'Весы',
  Scorpio: 'Скорпион',
  Sagittarius: 'Стрелец',
  Capricorn: 'Козерог',
  Aquarius: 'Водолей',
  Pisces: 'Рыбы',
  Fire: 'Огонь',
  Water: 'Вода',
  Air: 'Воздух',
  Earth: 'Земля',
};

const EN_TO_UK_ASTRO: Record<string, string> = {
  Sun: 'Сонце',
  Moon: 'Місяць',
  Mercury: 'Меркурій',
  Venus: 'Венера',
  Mars: 'Марс',
  Jupiter: 'Юпітер',
  Saturn: 'Сатурн',
  Uranus: 'Уран',
  Neptune: 'Нептун',
  Pluto: 'Плутон',
  Aries: 'Овен',
  Taurus: 'Телець',
  Gemini: 'Близнюки',
  Cancer: 'Рак',
  Leo: 'Лев',
  Virgo: 'Діва',
  Libra: 'Терези',
  Scorpio: 'Скорпіон',
  Sagittarius: 'Стрілець',
  Capricorn: 'Козоріг',
  Aquarius: 'Водолій',
  Pisces: 'Риби',
  Fire: 'Вогонь',
  Water: 'Вода',
  Air: 'Повітря',
  Earth: 'Земля',
};

export function localizeCorrespondenceTerm(raw: string, locale: 'ru' | 'uk' | 'en'): string {
  const normalized = raw.trim();
  const elementEntry = ELEMENT_CODE_LABELS[normalized.toLowerCase()];
  if (elementEntry) {
    return elementEntry[locale] ?? elementEntry.ru;
  }
  if (locale === 'en') {
    return ASTROLOGY_EN_MAP[normalized] ?? normalized;
  }
  if (locale === 'uk') {
    return ASTROLOGY_UK_MAP[normalized] ?? EN_TO_UK_ASTRO[normalized] ?? normalized;
  }
  return EN_TO_RU_ASTRO[normalized] ?? normalized;
}

function localizeAstrology(raw: string | null): LocalizedText | undefined {
  if (!raw) return undefined;
  return {
    ru: raw,
    uk: ASTROLOGY_UK_MAP[raw] ?? raw,
    en: ASTROLOGY_EN_MAP[raw] ?? raw,
  };
}

function toTarotCard(entry: RawLibraryCard, sourceAttribution: string): TarotCard {
  const isMajor = entry.arcana === 'major';
  const legacyId = isMajor
    ? `major-${entry.number}`
    : `${entry.suit ?? 'wands'}-${RANK_TO_LEGACY_SLUG[entry.rank] ?? entry.rank.toLowerCase()}`;

  const cardNumber = isMajor
    ? entry.number
    : RANK_TO_NUMBER[entry.rank] ?? entry.number;

  return {
    id: entry.id,
    legacyId,
    slug: entry.id,
    arcanaType: entry.arcana,
    suit: entry.suit ?? undefined,
    rank: entry.rank,
    number: cardNumber,
    romanNumeral: isMajor ? ROMAN_MAJOR[entry.number] ?? String(entry.number) : undefined,
    sortOrder: entry.number,
    elementKey: entry.element,
    element: ELEMENT_LABELS[entry.element],
    astrology: localizeAstrology(entry.astrology),
    name: {
      ru: entry.name.ru,
      uk: entry.name.uk,
      en: entry.name.en,
    },
    keywords: {
      ru: entry.keywords.upright.ru,
      uk: entry.keywords.upright.uk,
      en: [entry.name.en, ELEMENT_LABELS[entry.element].en ?? 'Tarot', isMajor ? 'Major Arcana' : 'Minor Arcana'],
    },
    reversedKeywords: {
      ru: entry.keywords.reversed.ru,
      uk: entry.keywords.reversed.uk,
      en: [entry.name.en, 'Reversed', 'Internalized'],
    },
    shortSummary: entry.upright.general,
    uprightMeaning: entry.upright.general,
    reversedMeaning: entry.reversed.general,
    uprightDetails: entry.upright,
    reversedDetails: entry.reversed,
    symbolism: entry.symbolism,
    contexts: {
      love: entry.upright.love,
      career: entry.upright.career,
      finance: entry.upright.finance,
      self: entry.upright.advice,
    },
    sourceAttribution,
    license: LICENSE_LABEL,
  };
}

const rawLibraryCache = createAsyncCache<RawLibraryShape>(async () => {
  const mod = await import('../../public/assets/aistudio/tarot-library-arcana_dfde446d.json');
  return (mod.default ?? mod) as unknown as RawLibraryShape;
});

const loadedLibraryCache = createAsyncCache<LoadedTarotLibrary>(async () => {
  const library = await rawLibraryCache.load();
  const sourceAttribution = `Традиция ${library.meta.tradition} · Библиотека ${library.meta.project} v${library.meta.version}`;
  return {
    meta: library.meta,
    suits: library.suits,
    cards: library.cards.map((entry) => toTarotCard(entry, sourceAttribution)),
    keyCombinations: library.keyCombinations,
    synthesisRules: library.synthesisRules,
  };
});

export function loadRawTarotLibrary(): Promise<RawLibraryShape> {
  return rawLibraryCache.load();
}

export function loadTarotLibrary(): Promise<LoadedTarotLibrary> {
  return loadedLibraryCache.load();
}
