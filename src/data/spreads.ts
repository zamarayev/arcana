import type {
  DailyReadingConfig,
  SolarMethodConfig,
  Spread,
  SpreadCategory,
} from '../domain/types';
import type { SpreadV4 } from '../domain/types/knowledge';
import { createAsyncCache } from './knowledge/asyncCache';
import {
  loadSpreadsV4,
  toLegacyRuntimeSpread,
} from './knowledge/spreadsV4';

export const SPREAD_CATEGORIES: SpreadCategory[] = [
  {
    id: 'cat-general',
    slug: 'general',
    sortOrder: 1,
    name: { ru: 'Универсальные', uk: 'Універсальні', en: 'Universal' },
    description: {
      ru: 'Универсальные расклады для прояснения текущей ситуации.',
      uk: 'Універсальні розклади для прояснення поточної ситуації.',
      en: 'Versatile spreads for clarifying current situations.',
    },
  },
  {
    id: 'cat-love',
    slug: 'love',
    sortOrder: 2,
    name: { ru: 'Любовь и отношения', uk: 'Кохання та стосунки', en: 'Love & Relationships' },
    description: {
      ru: 'Динамика пары, чувства, границы и потенциал сближения.',
      uk: 'Динаміка пари, почуття, межі та потенціал зближення.',
      en: 'Relationship dynamics, feelings, boundaries, and connection.',
    },
  },
  {
    id: 'cat-career',
    slug: 'career',
    sortOrder: 3,
    name: { ru: 'Работа и карьера', uk: 'Робота та кар’єра', en: 'Career & Work' },
    description: {
      ru: 'Проекты, профессиональный выбор, развитие и задачи.',
      uk: 'Проєкти, професійний вибір, розвиток і завдання.',
      en: 'Projects, professional choices, growth, and teamwork.',
    },
  },
  {
    id: 'cat-finance',
    slug: 'finance',
    sortOrder: 4,
    name: { ru: 'Финансы', uk: 'Фінанси', en: 'Finance' },
    description: {
      ru: 'Ресурсы, денежные решения, устойчивость и приоритеты.',
      uk: 'Ресурси, грошові рішення, стійкість і пріоритети.',
      en: 'Resources, money decisions, and financial stability.',
    },
  },
  {
    id: 'cat-self',
    slug: 'self',
    sortOrder: 5,
    name: { ru: 'Самопознание', uk: 'Самопізнання', en: 'Self-Discovery' },
    description: {
      ru: 'Внутреннее состояние, ресурс, точки роста и личный выбор.',
      uk: 'Внутрішній стан, ресурс, точки зростання та особистий вибір.',
      en: 'Inner state, personal resources, and self-reflection.',
    },
  },
  {
    id: 'cat-psychology',
    slug: 'psychology',
    sortOrder: 6,
    name: { ru: 'Психология', uk: 'Психологія', en: 'Psychology' },
    description: {
      ru: 'Внутренние конфликты, теневые паттерны, триггеры и опора.',
      uk: 'Внутрішні конфлікти, тіньові патерни, тригери та опора.',
      en: 'Inner dialogue, shadow integration, and emotional insight.',
    },
  },
  {
    id: 'cat-choices',
    slug: 'choices',
    sortOrder: 7,
    name: { ru: 'Выбор и решения', uk: 'Вибір і рішення', en: 'Choices' },
    description: {
      ru: 'Сравнение путей, взвешивание шагов и критерии выбора.',
      uk: 'Порівняння шляхів, зважування кроків і критерії вибору.',
      en: 'Comparing paths and weighing options.',
    },
  },
  {
    id: 'cat-family',
    slug: 'family',
    sortOrder: 8,
    name: { ru: 'Семья и окружение', uk: 'Родина та оточення', en: 'Family' },
    description: {
      ru: 'Атмосфера в доме, близкие связи и взаимная поддержка.',
      uk: 'Атмосфера в домі, близькі зв’язки та взаємна підтримка.',
      en: 'Home atmosphere, heritage, and family support.',
    },
  },
  {
    id: 'cat-friendship',
    slug: 'friendship',
    sortOrder: 9,
    name: { ru: 'Дружба', uk: 'Дружба', en: 'Friendship' },
    description: {
      ru: 'Доверие, границы и баланс в дружеских связях.',
      uk: 'Довіра, межі та баланс у дружніх зв’язках.',
      en: 'Trust, boundaries, and dynamics in friendships.',
    },
  },
  {
    id: 'cat-creativity',
    slug: 'creativity',
    sortOrder: 10,
    name: { ru: 'Творчество', uk: 'Творчість', en: 'Creativity' },
    description: {
      ru: 'Вдохновение, преодоление блоков и воплощение идей.',
      uk: 'Натхнення, подолання блоків та втілення ідей.',
      en: 'Inspiration, craft, and sharing creative work.',
    },
  },
  {
    id: 'cat-spirituality',
    slug: 'spirituality',
    sortOrder: 11,
    name: { ru: 'Духовность и смыслы', uk: 'Духовність і сенси', en: 'Spirituality' },
    description: {
      ru: 'Ценности, циклы, каббалистические и философские ориентиры.',
      uk: 'Цінності, цикли, кабалістичні та філософські орієнтири.',
      en: 'Values, cycles, and deeper meaning.',
    },
  },
  {
    id: 'cat-life-changes',
    slug: 'life_changes',
    sortOrder: 12,
    name: { ru: 'Жизненные перемены', uk: 'Життєві зміни', en: 'Life Changes' },
    description: {
      ru: 'Переходные этапы, переезды, перезагрузка и горизонты года.',
      uk: 'Перехідні етапи, переїзди, перезавантаження та горизонти року.',
      en: 'Transitions, chapter resets, and milestones.',
    },
  },
  {
    id: 'cat-wellbeing',
    slug: 'wellbeing',
    sortOrder: 13,
    name: { ru: 'Забота о себе', uk: 'Турбота про себе', en: 'Wellbeing' },
    description: {
      ru: 'Привычки отдыха, восстановление баланса сил (не медицинская диагностика).',
      uk: 'Звички відпочинку, відновлення балансу сил (не медична діагностика).',
      en: 'Rest habits and sustainable self-care (non-medical).',
    },
  },
];

export interface LoadedSpreadCatalog {
  spreads: Spread[];
  v4ById: Record<string, SpreadV4>;
}

const spreadCatalogCache = createAsyncCache<LoadedSpreadCatalog>(async () => {
  const allV4 = await loadSpreadsV4();
  const spreads = allV4
    .filter((spread) => spread.id !== 'spread-daily-card')
    .map(toLegacyRuntimeSpread);
  return {
    spreads,
    v4ById: Object.fromEntries(allV4.map((s) => [s.id, s])),
  };
});

export function getSpreadCatalogCache() {
  return spreadCatalogCache;
}

export async function loadSpreadCatalog(): Promise<Spread[]> {
  return (await spreadCatalogCache.load()).spreads;
}

export const DAILY_READING_CONFIG: DailyReadingConfig = {
  id: 'daily-arcana-ritual',
  version: 'arcana-daily-1.1',
  cardCount: 1,
  allowReversed: true,
  name: {
    ru: 'Ежедневный быстрый расклад',
    uk: 'Щоденний швидкий розклад',
    en: 'Daily Quick Draw',
  },
  description: {
    ru: 'Самостоятельная практика на одну карту: общая карта дня и независимые тематические карты по сферам жизни.',
    uk: 'Самостійна практика на одну карту: загальна карта дня та незалежні тематичні карти за сферами життя.',
    en: 'Standalone one-card daily reflection: general daily card plus independent thematic daily draws.',
  },
  instruction: {
    ru: 'Сделайте короткий вдох, выберите фокус дня и откройте карту.',
    uk: 'Зробіть короткий вдих, оберіть фокус дня та відкрийте карту.',
    en: 'Take a calm breath, choose your daily focus, and draw your card.',
  },
  positions: [
    {
      id: 'daily-focus',
      key: 'energy_of_day',
      sortOrder: 1,
      name: {
        ru: 'Энергия и фокус дня',
        uk: 'Енергія та фокус дня',
        en: 'Energy & Focus of the Day',
      },
      description: {
        ru: 'Главный лейтмотив дня, эмоциональный фон и конкретный практический шаг.',
        uk: 'Головний лейтмотив дня, емоційний фон і конкретний практичний крок.',
        en: 'Main motif of the day, emotional tone, and one concrete practical action.',
      },
    },
  ],
};

export const SOLAR_METHOD_CONFIG: SolarMethodConfig = {
  id: 'solar-arcana-13',
  version: 'arcana-solar-1.0',
  cardCount: 13,
  allowReversed: true,
  name: {
    ru: 'Соляр ARCANA (13 карт)',
    uk: 'Соляр ARCANA (13 карт)',
    en: 'ARCANA Solar (13 Cards)',
  },
  description: {
    ru: 'Авторская рабочая таро-методика персонального года: 1 центральная карта года и 12 карт персональных месяцев от одного дня рождения до следующего.',
    uk: 'Авторська робоча таро-методика персонального року: 1 центральна карта року та 12 карт персональних місяців від одного дня народження до наступного.',
    en: 'Original 13-card Personal Year Tarot spread: 1 central theme card and 12 personal month cards counted from birthday to birthday.',
  },
  disclaimer: {
    ru: 'Это таро-модель ARCANA, а не астрологический соляр: точное время и место рождения не требуются. Персональные месяцы отсчитываются от вашего дня рождения, а не с января по декабрь.',
    uk: 'Це таро-модель ARCANA, а не астрологічний соляр: точний час і місце народження не потрібні. Персональні місяці відлічуються від вашого дня народження, а не з січня по грудень.',
    en: 'ARCANA Tarot model (not an astrological solar return): birth time and place are not required. Personal months count from your birthday.',
  },
  centralPosition: {
    id: 'solar-center',
    key: 'solar_year_theme',
    sortOrder: 0,
    name: {
      ru: 'Центральная карта — тема персонального года',
      uk: 'Центральна карта — тема персонального року',
      en: 'Central Card — Personal Year Theme',
    },
    description: {
      ru: 'Сквозной урок, главная энергия и вектор всего вашего персонального года.',
      uk: 'Наскрізний урок, головна енергія та вектор усього вашого персонального року.',
      en: 'Core lesson and overarching direction of your personal year.',
    },
  },
  monthPositions: Array.from({ length: 12 }, (_, idx) => {
    const num = idx + 1;
    return {
      id: `solar-m-${num}`,
      key: `solar_month_${num}`,
      sortOrder: num,
      name: {
        ru: `Персональный месяц ${num}`,
        uk: `Персональний місяць ${num}`,
        en: `Personal Month ${num}`,
      },
      description: {
        ru: `Фокус, события и внутренняя задача ${num}-го персонального месяца от дня рождения.`,
        uk: `Фокус, події та внутрішнє завдання ${num}-го персонального місяця від дня народження.`,
        en: `Focus, events, and inner lesson for personal month ${num} after your birthday.`,
      },
    };
  }),
};
