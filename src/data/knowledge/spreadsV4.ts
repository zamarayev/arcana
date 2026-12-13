import type {
  KnowledgePackageManifest,
  PositionRelationship,
  SolarModel,
  SpreadCategoryV4,
  SpreadPositionV4,
  SpreadV4,
} from '../../domain/types/knowledge';
import type { Spread, SpreadCategorySlug } from '../../domain/types';
import { createAsyncCache } from './asyncCache';
import { loadExpansionModule, type ExpansionSpreadEntry } from './expansionModule';
import { makeLocalizedV4, toSimpleLocalizedText } from './localization';

function mapExpansionCategory(cat: string): SpreadCategoryV4 {
  switch (cat) {
    case 'daily':
      return 'universal';
    case 'self_discovery':
      return 'self_discovery';
    case 'decision':
      return 'choices';
    case 'love':
      return 'love';
    case 'astrological':
      return 'spirituality';
    case 'master':
    case 'general':
    default:
      return 'universal';
  }
}

function buildLinearRelationships(spreadId: string, positions: SpreadPositionV4[]): PositionRelationship[] {
  const rels: PositionRelationship[] = [];
  for (let i = 0; i < positions.length - 1; i += 1) {
    rels.push({
      id: `${spreadId}-rel-${i + 1}`,
      fromPositionId: positions[i].id,
      toPositionId: positions[i + 1].id,
      relationshipType: i === positions.length - 2 ? 'leads_to' : 'contextualizes',
      description: makeLocalizedV4({
        ru: `Позиция ${positions[i].drawingOrder} подготавливает и раскрывает контекст позиции ${positions[i + 1].drawingOrder}.`,
        uk: `Позиція ${positions[i].drawingOrder} готує та розкриває контекст позиції ${positions[i + 1].drawingOrder}.`,
        en: `Position ${positions[i].drawingOrder} frames and feeds into position ${positions[i + 1].drawingOrder}.`,
      }),
    });
  }
  return rels;
}

function convertExpansionSpread(entry: ExpansionSpreadEntry): SpreadV4 {
  const category = mapExpansionCategory(entry.category);
  const positions: SpreadPositionV4[] = entry.positions.map((pos) => ({
    id: `${entry.id}-pos-${pos.index}`,
    key: pos.role,
    role: pos.role,
    drawingOrder: pos.index,
    name: makeLocalizedV4(
      { ru: pos.name.ru, uk: pos.name.uk, en: pos.name.en },
      { statuses: { ru: 'approved', uk: 'approved', en: pos.name.en ? 'approved' : 'draft' } }
    ),
    description: makeLocalizedV4(
      pos.promptGuide ?? {
        ru: pos.name.ru,
        uk: pos.name.uk,
        en: pos.name.en,
      }
    ),
    promptGuide: pos.promptGuide ? makeLocalizedV4(pos.promptGuide) : undefined,
  }));

  const isMindBody = entry.id === 'spread-mind-body-spirit';
  const isRelMirror = entry.id === 'spread-relationship-mirror';
  const isSolarHouses = entry.id === 'spread-solar-year';

  const limitations = isMindBody
    ? makeLocalizedV4({
        ru: 'Не является медицинской или психиатрической диагностикой; отражает символический самоанализ ресурса.',
        uk: 'Не є медичною або психіатричною діагностикою; відображає символічний самоаналіз ресурсу.',
        en: 'Not a medical or clinical diagnosis; intended strictly for personal self-reflection.',
      })
    : isRelMirror
      ? makeLocalizedV4({
          ru: 'Не утверждает достоверность скрытых мыслей и чувств третьего лица; показывает ваши гипотезы и динамику взаимодействия.',
          uk: 'Не стверджує достовірність прихованих думок чи почуттів іншої людини; показує ваші гіпотези та динаміку взаємодії.',
          en: 'Does not claim telepathic certainty about another person’s inner thoughts; reflects your perspective and relational dynamic.',
        })
      : isSolarHouses
        ? makeLocalizedV4({
            ru: 'Расклад 12 астрологических домов — отдельная модель и не заменяет авторский 13-карточный Соляр персональных месяцев ARCANA.',
            uk: 'Розклад 12 астрологічних домів — окрема модель і не замінює авторський 13-картковий Соляр персональних місяців ARCANA.',
            en: 'Astrological 12-House wheel spread; kept distinct from ARCANA’s birthday-to-birthday 13-card Personal Year Solar model.',
          })
        : makeLocalizedV4({
            ru: 'Карты показывают вероятную динамику и точки выбора, а не предопределённый приговор.',
            uk: 'Карти показують ймовірну динаміку та точки вибору, а не наперед визначений вирок.',
            en: 'Highlights tendencies and decision points rather than fixed fatalistic outcomes.',
          });

  const relationships: PositionRelationship[] = buildLinearRelationships(entry.id, positions);
  if (entry.id === 'spread-choice-two-paths' && positions.length >= 5) {
    relationships.push({
      id: `${entry.id}-rel-compare`,
      fromPositionId: positions[2].id,
      toPositionId: positions[4].id,
      relationshipType: 'contrasts',
      description: makeLocalizedV4({
        ru: 'Прямое сравнение итоговых векторов Пути А и Пути Б.',
        uk: 'Пряме порівняння підсумкових векторів Шляху А та Шляху Б.',
      }),
    });
  }
  if (isRelMirror && positions.length >= 7) {
    relationships.push({
      id: `${entry.id}-rel-mirror-feelings`,
      fromPositionId: positions[2].id,
      toPositionId: positions[3].id,
      relationshipType: 'mirrors',
      description: makeLocalizedV4({
        ru: 'Сопоставление вашего эмоционального отклика и воспринимаемых чувств партнёра.',
        uk: 'Зіставлення вашого емоційного відгуку та сприйманих почуттів партнера.',
      }),
    });
  }
  if (entry.id === 'spread-celtic-cross' && positions.length >= 10) {
    relationships.push({
      id: `${entry.id}-rel-cross`,
      fromPositionId: positions[1].id,
      toPositionId: positions[0].id,
      relationshipType: 'challenges',
      description: makeLocalizedV4({
        ru: 'Вторая карта пересекает суть ситуации как главный вызов или катализатор.',
        uk: 'Друга карта перетинає суть ситуації як головний виклик або каталізатор.',
      }),
    });
  }

  return {
    id: entry.id,
    slug: entry.id.replace(/^spread-/, ''),
    version: '1.1.0',
    name: makeLocalizedV4(
      { ru: entry.name.ru, uk: entry.name.uk, en: entry.name.en },
      { statuses: { ru: 'approved', uk: 'approved', en: entry.name.en ? 'approved' : 'draft' } }
    ),
    description: makeLocalizedV4(entry.description),
    category,
    purpose: makeLocalizedV4(entry.description),
    cardCount: entry.cardCount,
    difficulty: entry.difficulty,
    positions,
    relationships,
    drawingOrder: positions.map((p) => p.drawingOrder),
    reversalPolicy: entry.allowsReversed ? 'user_preference' : 'upright_only',
    allowsReversed: entry.allowsReversed,
    interpretationMethod: makeLocalizedV4({
      ru: 'Трактовка каждой карты строго в роли её позиции с последующим синтезом стихий и доли Старших Арканов (ARCANA Module v1.1).',
      uk: 'Тлумачення кожної карти суворо в ролі її позиції з подальшим синтезом стихій і частки Старших Арканів (ARCANA Module v1.1).',
      en: 'Position-specific reading followed by elemental dignities and Major Arcana ratio synthesis.',
    }),
    recommendedQuestions: [
      makeLocalizedV4({
        ru: `Что важно увидеть в теме «${entry.name.ru}» прямо сейчас?`,
        uk: `Що важливо побачити в темі «${entry.name.uk}» просто зараз?`,
      }),
    ],
    timeHorizon: entry.id === 'spread-daily-card' ? 'day' : isSolarHouses ? 'year' : 'situational',
    limitations,
    sourceRefs: ['src-arcana-expansion-v1'],
    supportedPeriods:
      entry.id === 'spread-daily-card'
        ? ['day']
        : isSolarHouses
          ? ['year']
          : ['week', 'month'],
    supportedContexts: isSolarHouses ? ['solar'] : ['situation'],
  };
}

interface CustomSpreadBlueprint {
  id: string;
  slug: string;
  category: SpreadCategoryV4;
  secondaryCategories?: SpreadCategoryV4[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  allowsReversed: boolean;
  timeHorizon: SpreadV4['timeHorizon'];
  supportedPeriods: SpreadV4['supportedPeriods'];
  supportedContexts: SpreadV4['supportedContexts'];
  sourceRefs: string[];
  name: { ru: string; uk: string; en: string };
  description: { ru: string; uk: string; en: string };
  purpose: { ru: string; uk: string };
  limitations?: { ru: string; uk: string };
  positions: Array<{
    key: string;
    name: { ru: string; uk: string; en?: string };
    description: { ru: string; uk: string };
  }>;
}

const CUSTOM_BLUEPRINTS: CustomSpreadBlueprint[] = [
  {
    id: 'spread-three-threads',
    slug: 'three-threads-situation',
    category: 'universal',
    secondaryCategories: ['self_discovery'],
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'week',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Три нити ситуации', uk: 'Три нитки ситуації', en: 'Three Threads of Situation' },
    description: {
      ru: 'Корень вопроса, текущая точка опоры и вероятный вектор развития.',
      uk: 'Корінь питання, поточна точка опори та ймовірний вектор розвитку.',
      en: 'Root of the question, current anchor, and likely direction.',
    },
    purpose: {
      ru: 'Быстро увидеть суть происходящего без перегрузки деталями.',
      uk: 'Швидко побачити суть подій без перевантаження деталями.',
    },
    positions: [
      { key: 'root', name: { ru: 'Исток ситуации', uk: 'Витік ситуації' }, description: { ru: 'Что сформировало текущий запрос.', uk: 'Що сформувало поточний запит.' } },
      { key: 'present', name: { ru: 'Точка настоящего', uk: 'Точка теперішнього' }, description: { ru: 'Главная энергия прямо сейчас.', uk: 'Головна енергія просто зараз.' } },
      { key: 'vector', name: { ru: 'Ближайший вектор', uk: 'Найближчий вектор' }, description: { ru: 'Куда движется ситуация сейчас.', uk: 'Куди рухається ситуація зараз.' } },
    ],
  },
  {
    id: 'spread-love-mirror',
    slug: 'mirror-of-connection',
    category: 'love',
    secondaryCategories: ['family'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Зеркало близости', uk: 'Дзеркало близькості', en: 'Mirror of Closeness' },
    description: {
      ru: 'Пять карт о взаимных ожиданиях, скрытом напряжении и точке согласия.',
      uk: 'П’ять карт про взаємні очікування, приховану напругу та точку згоди.',
      en: 'Five cards on shared expectations, hidden friction, and common ground.',
    },
    purpose: {
      ru: 'Помогает бережно рассмотреть вклад каждой стороны и найти диалог.',
      uk: 'Допомагає дбайливо розглянути внесок кожної сторони й знайти діалог.',
    },
    limitations: {
      ru: 'Показывает гипотезы и динамику контакта, не гарантируя достоверность мыслей третьих лиц.',
      uk: 'Показує гіпотези та динаміку контакту, не гарантуючи достовірність думок третіх осіб.',
    },
    positions: [
      { key: 'love_self', name: { ru: 'Ваш искренний импульс', uk: 'Ваш щирий імпульс' }, description: { ru: 'Что вы привносите в контакт.', uk: 'Що ви привносите у контакт.' } },
      { key: 'love_partner', name: { ru: 'Позиция другой стороны', uk: 'Позиція іншої сторони' }, description: { ru: 'Воспринимаемый фокус партнёра.', uk: 'Сприйманий фокус партнера.' } },
      { key: 'love_bridge', name: { ru: 'Точка соприкосновения', uk: 'Точка дотику' }, description: { ru: 'На чём держится ваша связь.', uk: 'На чому тримається ваш зв’язок.' } },
      { key: 'love_shadow', name: { ru: 'Скрытая преграда', uk: 'Прихована перешкода' }, description: { ru: 'Невысказанное ожидание или страх.', uk: 'Невисловлене очікування чи страх.' } },
      { key: 'love_advice', name: { ru: 'Бережный шаг', uk: 'Дбайливий крок' }, description: { ru: 'Действие, укрепляющее доверие.', uk: 'Дія, що зміцнює довіру.' } },
    ],
  },
  {
    id: 'spread-career-compass',
    slug: 'career-compass',
    category: 'career',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['week', 'month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Карьерный компас', uk: 'Кар’єрний компас', en: 'Career Compass' },
    description: {
      ru: 'Четыре ориентира для оценки проекта, смены роли или рабочего выбора.',
      uk: 'Чотири орієнтири для оцінки проєкту, зміни ролі або робочого вибору.',
      en: 'Four bearings for evaluating projects, roles, and career direction.',
    },
    purpose: {
      ru: 'Отделить реальные возможности от усталости и наметить практический шаг.',
      uk: 'Відокремити реальні можливості від втоми й намітити практичний крок.',
    },
    positions: [
      { key: 'career_resource', name: { ru: 'Ключевой ресурс', uk: 'Ключовий ресурс' }, description: { ru: 'Сильный навык или опора.', uk: 'Сильна навичка або опора.' } },
      { key: 'career_challenge', name: { ru: 'Главная задача периода', uk: 'Головне завдання періоду' }, description: { ru: 'Где нужна дисциплина или новое решение.', uk: 'Де потрібна дисципліна чи нове рішення.' } },
      { key: 'career_environment', name: { ru: 'Внешний контекст', uk: 'Зовнішній контекст' }, description: { ru: 'Рынок и команда вокруг вас.', uk: 'Ринок і команда навколо вас.' } },
      { key: 'career_action', name: { ru: 'Практический шаг', uk: 'Практичний крок' }, description: { ru: 'Продуктивное направление усилий.', uk: 'Продуктивний напрямок зусиль.' } },
    ],
  },
  {
    id: 'spread-finance-balance',
    slug: 'finance-balance',
    category: 'finance',
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Баланс ресурсов', uk: 'Баланс ресурсів', en: 'Financial Resource Balance' },
    description: {
      ru: 'Анализ притока, утечек, финансовой опоры и стратегии.',
      uk: 'Аналіз притоку, витоків, фінансової опори та стратегії.',
      en: 'Review of inflows, leaks, anchors, and money strategy.',
    },
    purpose: {
      ru: 'Трезво рассмотреть финансовые привычки без иллюзий.',
      uk: 'Тверезо розглянути фінансові звички без ілюзій.',
    },
    positions: [
      { key: 'finance_inflow', name: { ru: 'Источник притока', uk: 'Джерело притоку' }, description: { ru: 'Где формируется финансовый потенциал.', uk: 'Де формується фінансовий потенціал.' } },
      { key: 'finance_leak', name: { ru: 'Зона утечки', uk: 'Зона витоку' }, description: { ru: 'На что уходят лишние ресурсы.', uk: 'На що витрачаються зайві ресурси.' } },
      { key: 'finance_anchor', name: { ru: 'Финансовая опора', uk: 'Фінансова опора' }, description: { ru: 'Что помогает сохранить устойчивость.', uk: 'Що допомагає зберегти стійкість.' } },
      { key: 'finance_strategy', name: { ru: 'Стратегия укрепления', uk: 'Стратегія зміцнення' }, description: { ru: 'Разумный вектор действий.', uk: 'Розумний вектор дій.' } },
    ],
  },
  {
    id: 'spread-inner-lighthouse',
    slug: 'inner-lighthouse',
    category: 'self_discovery',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'week',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Внутренний маяк', uk: 'Внутрішній маяк', en: 'Inner Lighthouse' },
    description: {
      ru: 'Сверка с состоянием: что истощает, что питает и на чём фокус.',
      uk: 'Звірка зі станом: що виснажує, що живить і на чому фокус.',
      en: 'Check-in on energy drains, nourishment, and core anchor.',
    },
    purpose: {
      ru: 'Восстановить контакт с собой в периоды усталости и перемен.',
      uk: 'Відновити контакт із собою в періоди втоми й змін.',
    },
    positions: [
      { key: 'self_drain', name: { ru: 'Что забирает силы', uk: 'Що забирає сили' }, description: { ru: 'Привычка или тревога, требующая внимания.', uk: 'Звичка чи тривога, що потребує уваги.' } },
      { key: 'self_nourish', name: { ru: 'Источник восстановления', uk: 'Джерело відновлення' }, description: { ru: 'Где находится ваш ресурс.', uk: 'Де міститься ваш ресурс.' } },
      { key: 'self_anchor', name: { ru: 'Главная опора недели', uk: 'Головна опора тижня' }, description: { ru: 'Качество, которое стоит беречь.', uk: 'Якість, яку варто берегти.' } },
    ],
  },
  {
    id: 'spread-home-hearth',
    slug: 'home-hearth',
    category: 'family',
    secondaryCategories: ['universal'],
    difficulty: 'beginner',
    allowsReversed: false,
    timeHorizon: 'week',
    supportedPeriods: ['week', 'month'],
    supportedContexts: [],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Атмосфера дома', uk: 'Атмосфера дому', en: 'Home & Hearth' },
    description: {
      ru: 'Настроение близкого круга, тема диалога и общий ритм дома.',
      uk: 'Настрій близького кола, тема діалогу та спільний ритм дому.',
      en: 'Family climate, unspoken needs, and unifying gesture.',
    },
    purpose: {
      ru: 'Почувствовать динамику семьи без лишней тревоги.',
      uk: 'Відчути динаміку родини без зайвої тривоги.',
    },
    positions: [
      { key: 'family_climate', name: { ru: 'Тон пространства', uk: 'Тон простору' }, description: { ru: 'Общая атмосфера дома.', uk: 'Загальна атмосфера дому.' } },
      { key: 'family_need', name: { ru: 'Что требует внимания', uk: 'Що потребує уваги' }, description: { ru: 'Где не хватает тепла.', uk: 'Де бракує тепла.' } },
      { key: 'family_harmony', name: { ru: 'Что объединяет', uk: 'Що об’єднує' }, description: { ru: 'Жест, укрепляющий близость.', uk: 'Жест, що зміцнює близькість.' } },
    ],
  },
  {
    id: 'spread-tree-of-life',
    slug: 'tree-of-life-10',
    category: 'spirituality',
    secondaryCategories: ['self_discovery'],
    difficulty: 'advanced',
    allowsReversed: false,
    timeHorizon: 'open',
    supportedPeriods: ['year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-golden-dawn-regardie', 'src-arcana-editorial-v4'],
    name: { ru: 'Древо Жизни (10 Сефирот)', uk: 'Дерево Життя (10 Сефірот)', en: 'Tree of Life (10 Sephiroth)' },
    description: {
      ru: 'Каббалистический расклад по десяти сферам Древа от Кетер (высший замысел) к Малкут (реальное воплощение).',
      uk: 'Кабалістичний розклад за десятьма сферами Дерева від Кетер (вищий задум) до Малкут (реальне втілення).',
      en: 'Kabbalistic 10-Sephiroth spread descending from Kether to Malkuth.',
    },
    purpose: {
      ru: 'Увидеть, как идея, чувства, разум и ограничения воплощаются в физическом результате.',
      uk: 'Побачити, як ідея, почуття, розум і обмеження втілюються у фізичному результаті.',
    },
    positions: [
      { key: 'kether', name: { ru: '1. Кетер — Высший смысл', uk: '1. Кетер — Вищий сенс' }, description: { ru: 'Исходный духовный импульс ситуации.', uk: 'Початковий духовний імпульс.' } },
      { key: 'chokmah', name: { ru: '2. Хокма — Творческая сила', uk: '2. Хокма — Творча сила' }, description: { ru: 'Мудрость и активное расширение.', uk: 'Мудрість і активне розширення.' } },
      { key: 'binah', name: { ru: '3. Бина — Понимание и форма', uk: '3. Біна — Розуміння та форма' }, description: { ru: 'Структура и границы вопроса.', uk: 'Структура й межі питання.' } },
      { key: 'chesed', name: { ru: '4. Хесед — Поддержка и рост', uk: '4. Хесед — Підтримка та зростання' }, description: { ru: 'Что помогает и расширяет.', uk: 'Що допомагає та розширює.' } },
      { key: 'geburah', name: { ru: '5. Гебура — Дисциплина и отсечение', uk: '5. Гебура — Дисципліна та межі' }, description: { ru: 'Необходимая строгость и выбор.', uk: 'Необхідна строгість і вибір.' } },
      { key: 'tiphareth', name: { ru: '6. Тиферет — Сердце равновесия', uk: '6. Тіферет — Серце рівноваги' }, description: { ru: 'Гармоничный центр ситуации.', uk: 'Гармонійний центр ситуації.' } },
      { key: 'netzach', name: { ru: '7. Нецах — Страсть и эмоции', uk: '7. Нецах — Пристрасть та емоції' }, description: { ru: 'Желания и стойкость сердца.', uk: 'Бажання та стійкість серця.' } },
      { key: 'hod', name: { ru: '8. Ход — Интеллект и коммуникация', uk: '8. Ход — Інтелект і комунікація' }, description: { ru: 'Планы, слова и анализ.', uk: 'Плани, слова та аналіз.' } },
      { key: 'yesod', name: { ru: '9. Йесод — Сны и привычки', uk: '9. Єсод — Сни та звички' }, description: { ru: 'Подсознательная основа перед действием.', uk: 'Підсвідома основа перед дією.' } },
      { key: 'malkuth', name: { ru: '10. Малкут — Земной итог', uk: '10. Малкут — Земний підсумок' }, description: { ru: 'Конкретное проявление в реальности.', uk: 'Конкретний прояв у реальності.' } },
    ],
  },
  {
    id: 'spread-chakra-alignment',
    slug: 'chakra-alignment-7',
    category: 'wellbeing',
    secondaryCategories: ['self_discovery'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'week',
    supportedPeriods: ['week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Настройка 7 центров баланса', uk: 'Налаштування 7 центрів балансу', en: 'Seven-Center Balance Alignment' },
    description: {
      ru: 'Символическая проверка внимания, привычек, границ и эмоциональной опоры по 7 уровням.',
      uk: 'Символічна перевірка уваги, звичок, меж та емоційної опори за 7 рівнями.',
      en: 'Reflective check-in on rest, habits, emotions, expression, and focus.',
    },
    purpose: {
      ru: 'Бережно отследить, где расходуется энергия в быту, творчестве и общении.',
      uk: 'Дбайливо відстежити, де витрачається енергія у побуті, творчості та спілкуванні.',
    },
    limitations: {
      ru: 'Строго нематериальная практика заботы о себе; не является медицинской или телесной диагностикой.',
      uk: 'Суворо немедична практика турботи про себе; не є медичною діагностикою.',
    },
    positions: [
      { key: 'wellbeing_grounding', name: { ru: '1. Опора и быт', uk: '1. Опора й побут' }, description: { ru: 'Чувство безопасности и база.', uk: 'Відчуття безпеки й база.' } },
      { key: 'creativity_flow', name: { ru: '2. Поток и радость', uk: '2. Потік і радість' }, description: { ru: 'Творческая живость и отдых.', uk: 'Творча жвавість і відпочинок.' } },
      { key: 'self_will', name: { ru: '3. Воля и границы', uk: '3. Воля та межі' }, description: { ru: 'Уверенность и личный выбор.', uk: 'Упевненість і особистий вибір.' } },
      { key: 'heart_empathy', name: { ru: '4. Принятие и тепло', uk: '4. Прийняття і тепло' }, description: { ru: 'Отношение к себе и близким.', uk: 'Ставлення до себе й близьких.' } },
      { key: 'voice_expression', name: { ru: '5. Голос и искренность', uk: '5. Голос і щирість' }, description: { ru: 'Свобода выражать мысли.', uk: 'Свобода висловлювати думки.' } },
      { key: 'clarity_insight', name: { ru: '6. Ясность взгляда', uk: '6. Ясність погляду' }, description: { ru: 'Внутреннее видение и фокус.', uk: 'Внутрішнє бачення та фокус.' } },
      { key: 'meaning_horizon', name: { ru: '7. Смысл и тишина', uk: '7. Сенс і тиша' }, description: { ru: 'Глобальный ориентир.', uk: 'Глобальний орієнтир.' } },
    ],
  },
  {
    id: 'spread-shadow-work',
    slug: 'shadow-integration',
    category: 'psychology',
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'open',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-jung-archetypes', 'src-arcana-editorial-v4'],
    name: { ru: 'Интеграция Тени', uk: 'Інтеграція Тіні', en: 'Shadow Integration' },
    description: {
      ru: 'Психологический расклад на исследование триггера, защит и скрытого ресурса.',
      uk: 'Психологічний розклад на дослідження тригера, захистів і прихованого ресурсу.',
      en: 'Reflective spread exploring persona, triggers, defense patterns, and hidden strengths.',
    },
    purpose: {
      ru: 'Перевести внутренний конфликт из самокритики в осознанную точку роста.',
      uk: 'Перевести внутрішній конфлікт із самокритики в усвідомлену точку зростання.',
    },
    positions: [
      { key: 'persona', name: { ru: 'Персона (что показываю миру)', uk: 'Персона (що показую світові)' }, description: { ru: 'Привычная социальная роль.', uk: 'Звична соціальна роль.' } },
      { key: 'trigger', name: { ru: 'Эмоциональный триггер', uk: 'Емоційний тригер' }, description: { ru: 'Что задевает острее всего.', uk: 'Що зачіпає найгостріше.' } },
      { key: 'shadow', name: { ru: 'Подавленная сторона', uk: 'Пригнічена сторона' }, description: { ru: 'Непризнанное качество или потребность.', uk: 'Невизнана якість або потреба.' } },
      { key: 'resource', name: { ru: 'Скрытая сила в Тени', uk: 'Прихована сила в Тіні' }, description: { ru: 'Какой ресурс там хранится.', uk: 'Який ресурс там зберігається.' } },
      { key: 'integration', name: { ru: 'Шаг интеграции', uk: 'Крок інтеграції' }, description: { ru: 'Бережное принятие.', uk: 'Дбайливе прийняття.' } },
    ],
  },
  {
    id: 'spread-friendship-circle',
    slug: 'friendship-dynamics',
    category: 'friendship',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Дружеская связь', uk: 'Дружній зв’язок', en: 'Friendship Bond' },
    description: {
      ru: 'Динамика дружбы: взаимная поддержка, границы и общий интерес.',
      uk: 'Динаміка дружби: взаємна підтримка, межі та спільний інтерес.',
      en: 'Friendship balance: shared trust, unspoken friction, and next step.',
    },
    purpose: {
      ru: 'Прояснить недосказанность или укрепить доверие в дружеском общении.',
      uk: 'Прояснити недомовленість або зміцнити довіру в дружньому спілкуванні.',
    },
    positions: [
      { key: 'friendship_bond', name: { ru: 'Что вас объединяет', uk: 'Що вас об’єднує' }, description: { ru: 'Общая ценность дружбы.', uk: 'Спільна цінність дружби.' } },
      { key: 'friendship_boundary', name: { ru: 'Личные границы', uk: 'Особисті межі' }, description: { ru: 'Где важно уважать дистанцию.', uk: 'Де важливо поважати дистанцію.' } },
      { key: 'friendship_friction', name: { ru: 'Источник напряжения', uk: 'Джерело напруги' }, description: { ru: 'Разные ожидания или темп.', uk: 'Різні очікування чи темп.' } },
      { key: 'friendship_step', name: { ru: 'Открытый шаг', uk: 'Відкритий крок' }, description: { ru: 'Как поддержать контакт.', uk: 'Як підтримати контакт.' } },
    ],
  },
  {
    id: 'spread-creative-spark',
    slug: 'creative-spark',
    category: 'creativity',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Творческая искра', uk: 'Творча іскра', en: 'Creative Spark' },
    description: {
      ru: 'Поиск вдохновения, преодоление творческого ступора и выход к форме.',
      uk: 'Пошук натхнення, подолання творчого ступору та вихід до форми.',
      en: 'Exploring inspiration, creative blocks, and craft discipline.',
    },
    purpose: {
      ru: 'Помогает запустить проект или выйти из перфекционизма.',
      uk: 'Допомагає запустити проєкт або вийти з перфекціонізму.',
    },
    positions: [
      { key: 'muse', name: { ru: 'Живой импульс идеи', uk: 'Живий імпульс ідеї' }, description: { ru: 'Где горит интерес.', uk: 'Де горить інтерес.' } },
      { key: 'block', name: { ru: 'Внутренний критик', uk: 'Внутрішній критик' }, description: { ru: 'Что тормозит воплощение.', uk: 'Що гальмує втілення.' } },
      { key: 'craft', name: { ru: 'Инструмент и мастерство', uk: 'Інструмент і майстерність' }, description: { ru: 'Через какую практику раскрыть идею.', uk: 'Через яку практику розкрити ідею.' } },
      { key: 'form', name: { ru: 'Воплощённый результат', uk: 'Втілений результат' }, description: { ru: 'Какую форму обретёт задумка.', uk: 'Якої форми набуде задум.' } },
    ],
  },
  {
    id: 'spread-transition-bridge',
    slug: 'transition-bridge',
    category: 'life_changes',
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Мост перемен', uk: 'Міст змін', en: 'Bridge of Transition' },
    description: {
      ru: 'Сопровождение в период переезда, смены этапа жизни или перестройки привычек.',
      uk: 'Супровід у період переїзду, зміни етапу життя або перебудови звичок.',
      en: 'Guidance across major transitions: release, threshold, emergence, anchor.',
    },
    purpose: {
      ru: 'Прожить переходный период без паники, сохраняя внутреннюю опору.',
      uk: 'Прожити перехідний період без паніки, зберігаючи внутрішню опору.',
    },
    positions: [
      { key: 'leaving', name: { ru: 'Что завершается', uk: 'Що завершується' }, description: { ru: 'Глава, которую пора отпустить.', uk: 'Глава, яку час відпустити.' } },
      { key: 'threshold', name: { ru: 'Точка порога', uk: 'Точка порога' }, description: { ru: 'Суть настоящего момента перемен.', uk: 'Суть теперішнього моменту змін.' } },
      { key: 'emerging', name: { ru: 'Что рождается', uk: 'Що народжується' }, description: { ru: 'Новая возможность впереди.', uk: 'Нова можливість попереду.' } },
      { key: 'anchor', name: { ru: 'Опора на мосту', uk: 'Опора на мосту' }, description: { ru: 'На что опираться в пути.', uk: 'На що спиратися в дорозі.' } },
    ],
  },
  {
    id: 'spread-wellbeing-ritual',
    slug: 'wellbeing-ritual',
    category: 'wellbeing',
    difficulty: 'beginner',
    allowsReversed: false,
    timeHorizon: 'week',
    supportedPeriods: ['week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Ритм заботы о себе', uk: 'Ритм турботи про себе', en: 'Self-Care Rhythm' },
    description: {
      ru: 'Три карты о режиме отдыха, бытовых привычках и бережном отношении к силам.',
      uk: 'Три карти про режим відпочинку, побутові звички та дбайливе ставлення до сил.',
      en: 'Three cards on rest, gentle habits, and sustainable pacing.',
    },
    purpose: {
      ru: 'Настроить спокойный ритм недели через привычки и паузы.',
      uk: 'Налаштувати спокійний ритм тижня через звички та паузи.',
    },
    limitations: {
      ru: 'Посвящён привычкам отдыха и саморегуляции; не заменяет обращение к врачу.',
      uk: 'Присвячений звичкам відпочинку й саморегуляції; не замінює звернення до лікаря.',
    },
    positions: [
      { key: 'rest_need', name: { ru: 'Чего просит усталость', uk: 'Чого просить втома' }, description: { ru: 'Какая пауза нужна сейчас.', uk: 'Яка пауза потрібна зараз.' } },
      { key: 'daily_habit', name: { ru: 'Полезная привычка', uk: 'Корисна звичка' }, description: { ru: 'Небольшое регулярное действие.', uk: 'Невелика регулярна дія.' } },
      { key: 'gentle_bound', name: { ru: 'Что стоит отложить', uk: 'Що варто відкласти' }, description: { ru: 'Лишняя нагрузка недели.', uk: 'Зайве навантаження тижня.' } },
    ],
  },
  {
    id: 'spread-spiritual-compass',
    slug: 'spiritual-compass',
    category: 'spirituality',
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Компас смысла', uk: 'Компас сенсу', en: 'Spiritual Meaning Compass' },
    description: {
      ru: 'Глубинный вопрос о ценностях, внутреннем зове и духовной практике.',
      uk: 'Глибинне питання про цінності, внутрішній поклик і духовну практику.',
      en: 'Values, inner calling, quiet insight, and daily practice.',
    },
    purpose: {
      ru: 'Свериться со своими глубинными ориентирами.',
      uk: 'Звіритися зі своїми глибинними орієнтирами.',
    },
    positions: [
      { key: 'calling', name: { ru: 'Зов души', uk: 'Поклик душі' }, description: { ru: 'Куда тянет внутренний смысл.', uk: 'Куди тягне внутрішній сенс.' } },
      { key: 'veil', name: { ru: 'Что мешает слышать себя', uk: 'Що заважає чути себе' }, description: { ru: 'Шум или иллюзия.', uk: 'Шум або ілюзія.' } },
      { key: 'lesson', name: { ru: 'Урок этапа', uk: 'Урок етапу' }, description: { ru: 'Главная мудрость периода.', uk: 'Головна мудрість періоду.' } },
      { key: 'practice', name: { ru: 'Опора в практике', uk: 'Опора у практиці' }, description: { ru: 'Тихий ритуал или принцип.', uk: 'Тихий ритуал або принцип.' } },
    ],
  },
  {
    id: 'spread-conflict-resolution',
    slug: 'conflict-dialogue',
    category: 'love',
    secondaryCategories: ['friendship', 'family'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'situational',
    supportedPeriods: ['week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Точка диалога', uk: 'Точка діалогу', en: 'Conflict Resolution Dialogue' },
    description: {
      ru: 'Разбор спора или недопонимания для поиска конструктивного разговора.',
      uk: 'Розбір суперечки чи непорозуміння для пошуку конструктивної розмови.',
      en: 'Clarifying conflict positions, common ground, and constructive next step.',
    },
    purpose: {
      ru: 'Снять остроту конфликта и увидеть, что важно каждой стороне.',
      uk: 'Зняти гостроту конфлікту й побачити, що важливо кожній стороні.',
    },
    positions: [
      { key: 'love_my_view', name: { ru: 'Моя позиция в споре', uk: 'Моя позиція у суперечці' }, description: { ru: 'Что я защищаю.', uk: 'Що я захищаю.' } },
      { key: 'love_other_view', name: { ru: 'Позиция собеседника', uk: 'Позиція співрозмовника' }, description: { ru: 'Что может стоять за его словами.', uk: 'Що може стояти за його словами.' } },
      { key: 'common_ground', name: { ru: 'Общий интерес', uk: 'Спільний інтерес' }, description: { ru: 'Где интересы совпадают.', uk: 'Де інтереси збігаються.' } },
      { key: 'dialogue_step', name: { ru: 'Лучший тон разговора', uk: 'Найкращий тон розмови' }, description: { ru: 'Как начать честный диалог.', uk: 'Як почати чесний діалог.' } },
    ],
  },
  {
    id: 'spread-burnout-recovery',
    slug: 'burnout-recovery',
    category: 'wellbeing',
    secondaryCategories: ['career'],
    difficulty: 'beginner',
    allowsReversed: false,
    timeHorizon: 'week',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Выход из перегрузки', uk: 'Вихід із перевантаження', en: 'Recovery from Overload' },
    description: {
      ru: 'Бережный план восстановления после напряжённой работы или стресса.',
      uk: 'Дбайливий план відновлення після напруженої роботи чи стресу.',
      en: 'Gentle recovery check-in after intense work periods.',
    },
    purpose: {
      ru: 'Заметить точку истощения и вернуть энергию простыми шагами.',
      uk: 'Помітити точку виснаження і повернути енергію простими кроками.',
    },
    limitations: {
      ru: 'Саморефлексия привычек и границ труда; не медицинская консультация.',
      uk: 'Саморефлексія звичок і меж праці; не медична консультація.',
    },
    positions: [
      { key: 'career_overload', name: { ru: 'Главный источник перегруза', uk: 'Головне джерело перевантаження' }, description: { ru: 'Что отнимает больше всего сил.', uk: 'Що забирає найбільше сил.' } },
      { key: 'boundary', name: { ru: 'Где сказать «стоп»', uk: 'Де сказати «стоп»' }, description: { ru: 'Граница, которую важно удержать.', uk: 'Межа, яку важливо втримати.' } },
      { key: 'recovery', name: { ru: 'Первая опора восстановления', uk: 'Перша опора відновлення' }, description: { ru: 'С чего начать отдых.', uk: 'З чого почати відпочинок.' } },
    ],
  },
  {
    id: 'spread-money-mindset',
    slug: 'money-mindset',
    category: 'finance',
    secondaryCategories: ['psychology'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Психология денег', uk: 'Психологія грошей', en: 'Money Mindset' },
    description: {
      ru: 'Как внутренние убеждения и страхи влияют на финансовые решения.',
      uk: 'Як внутрішні переконання та страхи впливають на фінансові рішення.',
      en: 'How beliefs and habits shape financial choices.',
    },
    purpose: {
      ru: 'Обнаружить ограничивающий финансовый сценарий и практический шаг роста.',
      uk: 'Виявити обмежувальний фінансовий сценарій і практичний крок зростання.',
    },
    positions: [
      { key: 'finance_belief', name: { ru: 'Привычное убеждение', uk: 'Звичне переконання' }, description: { ru: 'Какая установка ведёт решениями.', uk: 'Яка установка керує рішеннями.' } },
      { key: 'finance_fear', name: { ru: 'Тревога или блок', uk: 'Тривога або блок' }, description: { ru: 'Что мешает просить или копить.', uk: 'Що заважає просити або накопичувати.' } },
      { key: 'finance_skill', name: { ru: 'Сильное качество', uk: 'Сильна якість' }, description: { ru: 'Навык обращения с деньгами.', uk: 'Навичка поводження з грошима.' } },
      { key: 'finance_next', name: { ru: 'Разумный шаг', uk: 'Розумний крок' }, description: { ru: 'Что внедрить в ближайший месяц.', uk: 'Що впровадити найближчого місяця.' } },
    ],
  },
  {
    id: 'spread-new-project-launch',
    slug: 'project-launch-5',
    category: 'career',
    secondaryCategories: ['creativity'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Запуск нового проекта', uk: 'Запуск нового проєкту', en: 'New Project Launch' },
    description: {
      ru: 'Пять карт проверки идеи перед стартом: замысел, ресурсы, риск, фокус и результат.',
      uk: 'П’ять карт перевірки ідеї перед стартом: задум, ресурси, ризик, фокус і результат.',
      en: 'Five-card pre-launch check: vision, readiness, risk, milestone, outcome.',
    },
    purpose: {
      ru: 'Оценить готовность идеи к запуску без розовых очков.',
      uk: 'Оцінити готовність ідеї до запуску без рожевих окулярів.',
    },
    positions: [
      { key: 'career_vision', name: { ru: 'Суть проекта', uk: 'Суть проєкту' }, description: { ru: 'Ядро ценности для людей.', uk: 'Ядро цінності для людей.' } },
      { key: 'career_readiness', name: { ru: 'Готовность и ресурсы', uk: 'Готовність і ресурси' }, description: { ru: 'Что уже собрано.', uk: 'Що вже зібрано.' } },
      { key: 'career_risk', name: { ru: 'Слепая зона и риск', uk: 'Сліпа зона та ризик' }, description: { ru: 'Что стоит подстраховать.', uk: 'Що варто підстрахувати.' } },
      { key: 'career_milestone', name: { ru: 'Первый этап', uk: 'Перший етап' }, description: { ru: 'С какого шага начать.', uk: 'З якого кроку почати.' } },
      { key: 'career_outcome', name: { ru: 'Перспектива развития', uk: 'Перспектива розвитку' }, description: { ru: 'Вероятная отдача проекта.', uk: 'Ймовірна віддача проєкту.' } },
    ],
  },
  {
    id: 'spread-family-roots',
    slug: 'family-roots',
    category: 'family',
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'open',
    supportedPeriods: ['year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Корни и поддержка семьи', uk: 'Коріння та підтримка родини', en: 'Family Roots & Support' },
    description: {
      ru: 'Расклад о семейных сценариях, унаследованной силе и здоровых границах.',
      uk: 'Розклад про родинні сценарії, успадковану силу та здорові межі.',
      en: 'Inherited strengths, recurring patterns, and caring boundaries.',
    },
    purpose: {
      ru: 'Увидеть, на какую семейную силу можно опереться и что хочется делать по-новому.',
      uk: 'Побачити, на яку родинну силу можна спиратися і що хочеться робити по-новому.',
    },
    positions: [
      { key: 'heritage', name: { ru: 'Сила рода и опыта', uk: 'Сила роду й досвіду' }, description: { ru: 'Лучшая опора из прошлого.', uk: 'Найкраща опора з минулого.' } },
      { key: 'pattern', name: { ru: 'Повторяющийся сценарий', uk: 'Повторюваний сценарій' }, description: { ru: 'Привычка, требующая осознанности.', uk: 'Звичка, що потребує усвідомленості.' } },
      { key: 'love_bridge', name: { ru: 'Что исцеляет контакт', uk: 'Що зцілює контакт' }, description: { ru: 'Бережный шаг в общении.', uk: 'Дбайливий крок у спілкуванні.' } },
    ],
  },
  {
    id: 'spread-horseshoe-7',
    slug: 'horseshoe-classic',
    category: 'universal',
    secondaryCategories: ['life_changes'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Классическая Подкова (7 карт)', uk: 'Класична Підкова (7 карт)', en: 'Classic Horseshoe (7 Cards)' },
    description: {
      ru: 'Развёрнутый линейно-дуговой расклад для оценки динамики дела от прошлого к итогу.',
      uk: 'Розгорнутий лінійно-дуговий розклад для оцінки динаміки справи від минулого до підсумку.',
      en: 'Traditional 7-card Horseshoe tracking past, present, influences, obstacle, environment, advice, outcome.',
    },
    purpose: {
      ru: 'Сбалансированный средний расклад, глубже 3 карт и компактнее Кельтского креста.',
      uk: 'Збалансований середній розклад, глибший за 3 карти й компактніший за Кельтський хрест.',
    },
    positions: [
      { key: 'past', name: { ru: '1. Прошлое', uk: '1. Минуле' }, description: { ru: 'Предпосылки ситуации.', uk: 'Передумови ситуації.' } },
      { key: 'present', name: { ru: '2. Настоящее', uk: '2. Теперішнє' }, description: { ru: 'Текущий момент.', uk: 'Поточний момент.' } },
      { key: 'hidden', name: { ru: '3. Скрытые влияния', uk: '3. Приховані впливи' }, description: { ru: 'Неочевидный фактор.', uk: 'Неочевидний фактор.' } },
      { key: 'obstacle', name: { ru: '4. Препятствие', uk: '4. Перешкода' }, description: { ru: 'Что сдерживает рост.', uk: 'Що стримує зростання.' } },
      { key: 'environment', name: { ru: '5. Влияние окружения', uk: '5. Вплив оточення' }, description: { ru: 'Люди и обстоятельства.', uk: 'Люди й обставини.' } },
      { key: 'advice', name: { ru: '6. Лучший совет', uk: '6. Найкраща порада' }, description: { ru: 'Рекомендуемая позиция.', uk: 'Рекомендована позиція.' } },
      { key: 'outcome', name: { ru: '7. Вероятный итог', uk: '7. Ймовірний підсумок' }, description: { ru: 'Куда всё ведёт.', uk: 'Куди все веде.' } },
    ],
  },
  {
    id: 'spread-crossroads-4',
    slug: 'crossroads-decision',
    category: 'choices',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'situational',
    supportedPeriods: ['week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Перекрёсток решения', uk: 'Перехрестя рішення', en: 'Decision Crossroads' },
    description: {
      ru: 'Быстрый 4-карточный расклад «делать или подождать»: плюсы, цена и ясность.',
      uk: 'Швидкий 4-картковий розклад «робити чи почекати»: плюси, ціна та ясність.',
      en: 'Quick 4-card decision matrix: action vs pause, gain, cost, clarity.',
    },
    purpose: {
      ru: 'Увидеть последствия спешки и паузы перед принятием решения.',
      uk: 'Побачити наслідки поспіху та паузи перед ухваленням рішення.',
    },
    positions: [
      { key: 'if_act', name: { ru: 'Если действовать сейчас', uk: 'Якщо діяти зараз' }, description: { ru: 'Динамика активного шага.', uk: 'Динаміка активного кроку.' } },
      { key: 'if_wait', name: { ru: 'Если взять паузу', uk: 'Якщо взяти паузу' }, description: { ru: 'Что даст выжидание.', uk: 'Що дасть очікування.' } },
      { key: 'price', name: { ru: 'Цена выбора', uk: 'Ціна вибору' }, description: { ru: 'Чем придётся пожертвовать.', uk: 'Чим доведеться пожертвувати.' } },
      { key: 'clarity', name: { ru: 'Главный критерий', uk: 'Головний критерій' }, description: { ru: 'На что ориентироваться.', uk: 'На що орієнтуватися.' } },
    ],
  },
  {
    id: 'spread-moon-cycle',
    slug: 'lunar-cycle-4',
    category: 'spirituality',
    secondaryCategories: ['self_discovery'],
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Лунный цикл месяца', uk: 'Місячний цикл місяця', en: 'Lunar Month Cycle' },
    description: {
      ru: 'Ритм четырёх фаз месяца: намерение, рост усилий, кульминация и освобождение.',
      uk: 'Ритм чотирьох фаз місяця: намір, зростання зусиль, кульмінація та звільнення.',
      en: 'Four lunar phases: intention, growth, illumination, and release.',
    },
    purpose: {
      ru: 'Согласовать личные планы с естественным ритмом цикла на 28 дней.',
      uk: 'Узгодити особисті плани з природним ритмом циклу на 28 днів.',
    },
    positions: [
      { key: 'new_moon', name: { ru: 'Новолуние: Намерение', uk: 'Молодик: Намір' }, description: { ru: 'Что посеять в начале цикла.', uk: 'Що посіяти на початку циклу.' } },
      { key: 'waxing', name: { ru: 'Рост: Главный шаг', uk: 'Зростання: Головний крок' }, description: { ru: 'Куда вложить энергию.', uk: 'Куди вкласти енергію.' } },
      { key: 'full_moon', name: { ru: 'Полнолуние: Ясность', uk: 'Повня: Ясність' }, description: { ru: 'Пик и озарение цикла.', uk: 'Пік та осяяння циклу.' } },
      { key: 'waning', name: { ru: 'Убывание: Отпускание', uk: 'Спадання: Відпускання' }, description: { ru: 'От чего освободиться.', uk: 'Від чого звільнитися.' } },
    ],
  },
  {
    id: 'spread-inner-dialogue',
    slug: 'inner-dialogue-3',
    category: 'psychology',
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'situational',
    supportedPeriods: ['day', 'week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-jung-archetypes', 'src-arcana-editorial-v4'],
    name: { ru: 'Внутренний диалог', uk: 'Внутрішній діалог', en: 'Inner Dialogue' },
    description: {
      ru: 'Три голоса внутри: рациональный ум, уязвимые чувства и мудрый внутренний взрослый.',
      uk: 'Три голоси всередині: раціональний розум, вразливі почуття і мудрий внутрішній дорослий.',
      en: 'Three inner voices: rational mind, emotional truth, and grounded advisor.',
    },
    purpose: {
      ru: 'Помирить сомнения головы и тревоги сердца перед важным разговором или решением.',
      uk: 'Помирити сумніви голови та тривоги серця перед важливою розмовою або рішенням.',
    },
    positions: [
      { key: 'rational', name: { ru: 'Голос разума', uk: 'Голос розуму' }, description: { ru: 'Как ситуация выглядит логически.', uk: 'Як ситуація виглядає логічно.' } },
      { key: 'heart', name: { ru: 'Голос чувств', uk: 'Голос почуттів' }, description: { ru: 'Что на самом деле болит или радует.', uk: 'Що насправді болить або тішить.' } },
      { key: 'wise_self', name: { ru: 'Мудрый советник', uk: 'Мудрий радник' }, description: { ru: 'Зрелый синтез обоих голосов.', uk: 'Зрілий синтез обох голосів.' } },
    ],
  },
  {
    id: 'spread-annual-horizon',
    slug: 'annual-quarters-5',
    category: 'life_changes',
    secondaryCategories: ['universal'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'year',
    supportedPeriods: ['year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Горизонт четырёх кварталов', uk: 'Горизонт чотирьох кварталів', en: 'Four-Quarter Horizon' },
    description: {
      ru: 'Обзор года по четырём сезонам-кварталам плюс главная нить всего периода.',
      uk: 'Огляд року за чотирма сезонами-кварталами плюс головна нитка всього періоду.',
      en: 'Calendar overview across four quarters plus overarching year lesson.',
    },
    purpose: {
      ru: 'Спланировать календарный год крупными мазками, не смешивая с личным Соляром.',
      uk: 'Спланувати календарний рік великими мазками, не змішуючи з особистим Соляром.',
    },
    positions: [
      { key: 'q1', name: { ru: '1-й квартал', uk: '1-й квартал' }, description: { ru: 'Старт и первые задачи.', uk: 'Старт і перші завдання.' } },
      { key: 'q2', name: { ru: '2-й квартал', uk: '2-й квартал' }, description: { ru: 'Развитие и движение.', uk: 'Розвиток і рух.' } },
      { key: 'q3', name: { ru: '3-й квартал', uk: '3-й квартал' }, description: { ru: 'Кульминация и урожай.', uk: 'Кульмінація та врожай.' } },
      { key: 'q4', name: { ru: '4-й квартал', uk: '4-й квартал' }, description: { ru: 'Итоги и пересборка.', uk: 'Підсумки та перезбирання.' } },
      { key: 'year_core', name: { ru: 'Главная тема периода', uk: 'Головна тема періоду' }, description: { ru: 'Сквозной фокус.', uk: 'Наскрізний фокус.' } },
    ],
  },
  {
    id: 'spread-team-dynamics',
    slug: 'team-dynamics-4',
    category: 'career',
    secondaryCategories: ['friendship'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Динамика команды', uk: 'Динаміка команди', en: 'Team & Collaboration' },
    description: {
      ru: 'Оценка роли в коллективе, точек трения и потенциала сотрудничества.',
      uk: 'Оцінка ролі в колективі, точок тертя та потенціалу співпраці.',
      en: 'Your role, team tension, synergy point, and collaborative outcome.',
    },
    purpose: {
      ru: 'Понять, как выстраивать границы и кооперацию в совместном деле.',
      uk: 'Зрозуміти, як вибудовувати межі та кооперацію у спільній справі.',
    },
    positions: [
      { key: 'career_role', name: { ru: 'Ваша роль сейчас', uk: 'Ваша роль зараз' }, description: { ru: 'Какой вклад вы делаете.', uk: 'Який внесок ви робите.' } },
      { key: 'career_friction', name: { ru: 'Точка трения', uk: 'Точка тертя' }, description: { ru: 'Где возникают разногласия.', uk: 'Де виникають розбіжності.' } },
      { key: 'synergy', name: { ru: 'Сила команды', uk: 'Сила команди' }, description: { ru: 'На чём строится общий успех.', uk: 'На чому будується спільний успіх.' } },
      { key: 'career_result', name: { ru: 'Общий вектор', uk: 'Загальний вектор' }, description: { ru: 'Результат сотрудничества.', uk: 'Результат співпраці.' } },
    ],
  },
  {
    id: 'spread-gratitude-harvest',
    slug: 'gratitude-harvest-3',
    category: 'self_discovery',
    secondaryCategories: ['wellbeing'],
    difficulty: 'beginner',
    allowsReversed: false,
    timeHorizon: 'week',
    supportedPeriods: ['week', 'month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Урожай благодарности', uk: 'Урожай вдячності', en: 'Gratitude & Harvest' },
    description: {
      ru: 'Спокойный итоговый расклад месяца или недели: дар, усвоенный урок и опора дальше.',
      uk: 'Спокійний підсумковий розклад місяця або тижня: дар, засвоєний урок і опора далі.',
      en: 'Closing reflection: gift received, lesson learned, strength to carry forward.',
    },
    purpose: {
      ru: 'Зафиксировать прогресс и поддержать уверенность перед следующим этапом.',
      uk: 'Зафіксувати прогрес і підтримати впевненість перед наступним етапом.',
    },
    positions: [
      { key: 'gift', name: { ru: 'Главный дар этапа', uk: 'Головний дар етапу' }, description: { ru: 'Что ценного пришло к вам.', uk: 'Що цінного прийшло до вас.' } },
      { key: 'lesson', name: { ru: 'Усвоенный урок', uk: 'Засвоєний урок' }, description: { ru: 'В чём вы выросли.', uk: 'У чому ви виросли.' } },
      { key: 'carry_forward', name: { ru: 'Что взять с собой', uk: 'Що взяти із собою' }, description: { ru: 'Качество для следующего шага.', uk: 'Якість для наступного кроку.' } },
    ],
  },
  {
    id: 'spread-mentor-lesson',
    slug: 'mentor-voice-3',
    category: 'self_discovery',
    secondaryCategories: ['psychology'],
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'situational',
    supportedPeriods: ['week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Урок наставника', uk: 'Урок наставника', en: 'Voice of Experience' },
    description: {
      ru: 'Поиск зрелого взгляда на сложную задачу через призму опыта и практики.',
      uk: 'Пошук зрілого погляду на складне завдання крізь призму досвіду та практики.',
      en: 'Perspective check: blind spot, mature insight, practical habit.',
    },
    purpose: {
      ru: 'Выйти из суеты и увидеть решение с высоты накопленного опыта.',
      uk: 'Вийти із метушні та побачити рішення з висоти накопиченого досвіду.',
    },
    positions: [
      { key: 'blind_spot', name: { ru: 'Что я упускаю', uk: 'Що я пропускаю' }, description: { ru: 'Незаметная деталь ситуации.', uk: 'Непомітна деталь ситуації.' } },
      { key: 'wisdom', name: { ru: 'Зрелый взгляд', uk: 'Зрілий погляд' }, description: { ru: 'Как бы поступил мастер.', uk: 'Як би вчинив майстер.' } },
      { key: 'practice_step', name: { ru: 'Малое действие', uk: 'Мала дія' }, description: { ru: 'Конкретный шаг сегодня.', uk: 'Конкретний крок сьогодні.' } },
    ],
  },
  {
    id: 'spread-relationship-boundaries',
    slug: 'healthy-boundaries-4',
    category: 'love',
    secondaryCategories: ['psychology', 'friendship'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Здоровые границы в паре', uk: 'Здорові межі в парі', en: 'Healthy Relational Boundaries' },
    description: {
      ru: 'Как сохранять близость, не теряя личного пространства и самоуважения.',
      uk: 'Як зберігати близькість, не втрачаючи особистого простору та самоповаги.',
      en: 'Balancing intimacy, personal space, unspoken compromise, and respect.',
    },
    purpose: {
      ru: 'Увидеть баланс между «мы» и «я» в близких отношениях.',
      uk: 'Побачити баланс між «ми» та «я» у близьких стосунках.',
    },
    positions: [
      { key: 'love_space', name: { ru: 'Моё пространство', uk: 'Мій простір' }, description: { ru: 'Что важно беречь для себя.', uk: 'Що важливо берегти для себе.' } },
      { key: 'love_closeness', name: { ru: 'Наше общее «мы»', uk: 'Наше спільне «ми»' }, description: { ru: 'Где живёт настоящее тепло.', uk: 'Де живе справжнє тепло.' } },
      { key: 'overgiving', name: { ru: 'Где есть перекос', uk: 'Де є перекіс' }, description: { ru: 'Лишняя уступка или контроль.', uk: 'Зайва поступка чи контроль.' } },
      { key: 'respect_step', name: { ru: 'Шаг к равновесию', uk: 'Крок до рівноваги' }, description: { ru: 'Как укрепить взаимное уважение.', uk: 'Як зміцнити взаємну повагу.' } },
    ],
  },
  {
    id: 'spread-financial-crossroads',
    slug: 'financial-choice-4',
    category: 'finance',
    secondaryCategories: ['choices'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Финансовое решение', uk: 'Фінансове рішення', en: 'Financial Decision Check' },
    description: {
      ru: 'Оценка крупной покупки, вложения или смены источника дохода.',
      uk: 'Оцінка великої покупки, вкладення або зміни джерела доходу.',
      en: 'Checking readiness, hidden costs, stability impact, and advice for a money choice.',
    },
    purpose: {
      ru: 'Снизить импульсивность перед денежным шагом.',
      uk: 'Зменшити імпульсивність перед грошовим кроком.',
    },
    positions: [
      { key: 'finance_value', name: { ru: 'Реальная ценность шага', uk: 'Реальна цінність кроку' }, description: { ru: 'Что это принесёт на практике.', uk: 'Що це принесе на практиці.' } },
      { key: 'finance_hidden_cost', name: { ru: 'Скрытая цена', uk: 'Прихована ціна' }, description: { ru: 'Неочевидные расходы времени или денег.', uk: 'Неочевидні витрати часу чи грошей.' } },
      { key: 'finance_safety', name: { ru: 'Запас прочности', uk: 'Запас міцності' }, description: { ru: 'Как это влияет на устойчивость.', uk: 'Як це впливає на стійкість.' } },
      { key: 'finance_advice', name: { ru: 'Итоговый ориентир', uk: 'Підсумковий орієнтир' }, description: { ru: 'Взвешенная рекомендация.', uk: 'Зважена рекомендація.' } },
    ],
  },
  {
    id: 'spread-creativity-audience',
    slug: 'voice-to-world-3',
    category: 'creativity',
    secondaryCategories: ['career'],
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Выход работы в мир', uk: 'Вихід роботи у світ', en: 'Sharing Creative Work' },
    description: {
      ru: 'Помощь при страхе публикации, выступления или презентации своего творчества.',
      uk: 'Допомога при страху публікації, виступу чи презентації своєї творчості.',
      en: 'Overcoming fear of visibility when sharing work publicly.',
    },
    purpose: {
      ru: 'Поддержать смелость показать результат другим людям.',
      uk: 'Підтримати сміливість показати результат іншим людям.',
    },
    positions: [
      { key: 'message', name: { ru: 'Главная суть послания', uk: 'Головна суть послання' }, description: { ru: 'Что важно донести.', uk: 'Що важливо донести.' } },
      { key: 'fear', name: { ru: 'Страх оценки', uk: 'Страх оцінки' }, description: { ru: 'Что мешает выложить работу.', uk: 'Що заважає показати роботу.' } },
      { key: 'audience', name: { ru: 'Отклик мира', uk: 'Відгук світу' }, description: { ru: 'Кто и как это примет.', uk: 'Хто і як це сприйме.' } },
    ],
  },
  {
    id: 'spread-life-reset-5',
    slug: 'life-reset-5',
    category: 'life_changes',
    secondaryCategories: ['wellbeing'],
    difficulty: 'intermediate',
    allowsReversed: true,
    timeHorizon: 'month',
    supportedPeriods: ['month', 'year'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Перезагрузка этапа', uk: 'Перезавантаження етапу', en: 'Chapter Reset (5 Cards)' },
    description: {
      ru: 'Наведение порядка в целях, делах и привычках при ощущении застоя.',
      uk: 'Наведення ладу в цілях, справах і звичках при відчутті застою.',
      en: 'Resetting stagnant routines: clear out, prioritize, refresh, stabilize.',
    },
    purpose: {
      ru: 'Наметить ясную последовательность шагов обновления.',
      uk: 'Намітити ясну послідовність кроків оновлення.',
    },
    positions: [
      { key: 'stagnant', name: { ru: 'Что устарело', uk: 'Що застаріло' }, description: { ru: 'Дело или формат, потерявший смысл.', uk: 'Справа чи формат, що втратив сенс.' } },
      { key: 'keep', name: { ru: 'Что сохранить', uk: 'Що зберегти' }, description: { ru: 'Верная опора.', uk: 'Вірна опора.' } },
      { key: 'fresh_air', name: { ru: 'Свежий импульс', uk: 'Свіжий імпульс' }, description: { ru: 'Что добавить нового.', uk: 'Що додати нового.' } },
      { key: 'first_week', name: { ru: 'Первые 7 дней', uk: 'Перші 7 днів' }, description: { ru: 'Реалистичный старт.', uk: 'Реалістичний старт.' } },
      { key: 'horizon', name: { ru: 'Новое равновесие', uk: 'Нова рівновага' }, description: { ru: 'К какому состоянию вы идёте.', uk: 'До якого стану ви йдете.' } },
    ],
  },
  {
    id: 'spread-quick-yes-no-nuance',
    slug: 'choice-clarity-3',
    category: 'choices',
    secondaryCategories: ['universal'],
    difficulty: 'beginner',
    allowsReversed: true,
    timeHorizon: 'situational',
    supportedPeriods: ['day', 'week'],
    supportedContexts: ['situation'],
    sourceRefs: ['src-arcana-editorial-v4'],
    name: { ru: 'Ясность выбора (За / Против / Совет)', uk: 'Ясність вибору (За / Проти / Порада)', en: 'Choice Clarity (For / Caution / Advice)' },
    description: {
      ru: 'Взвешенный взгляд на решение без слепого «да/нет»: аргумент за, риск и рекомендация.',
      uk: 'Зважений погляд на рішення без сліпого «так/ні»: аргумент за, ризик і рекомендація.',
      en: 'Nuanced decision triads replacing rigid yes/no answers with support, risk, and advice.',
    },
    purpose: {
      ru: 'Быстро взвесить конкретный шаг и увидеть его скрытый нюанс.',
      uk: 'Швидко зважити конкретний крок і побачити його прихований нюанс.',
    },
    positions: [
      { key: 'argument_for', name: { ru: 'Аргумент «За»', uk: 'Аргумент «За»' }, description: { ru: 'Что поддержит этот выбор.', uk: 'Що підтримає цей вибір.' } },
      { key: 'caution', name: { ru: 'Осторожность / риск', uk: 'Обережність / ризик' }, description: { ru: 'Что важно учесть заранее.', uk: 'Що важливо врахувати заздалегідь.' } },
      { key: 'advice', name: { ru: 'Мудрый ориентир', uk: 'Мудрий орієнтир' }, description: { ru: 'Итоговая позиция действия.', uk: 'Підсумкова позиція дії.' } },
    ],
  },
];

function buildCustomSpread(bp: CustomSpreadBlueprint): SpreadV4 {
  const positions: SpreadPositionV4[] = bp.positions.map((p, idx) => ({
    id: `${bp.id}-pos-${idx + 1}`,
    key: p.key,
    role: p.key,
    drawingOrder: idx + 1,
    name: makeLocalizedV4(p.name),
    description: makeLocalizedV4(p.description),
  }));

  return {
    id: bp.id,
    slug: bp.slug,
    version: '1.1.0',
    name: makeLocalizedV4(bp.name, { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }),
    description: makeLocalizedV4(bp.description, { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }),
    category: bp.category,
    secondaryCategories: bp.secondaryCategories,
    purpose: makeLocalizedV4(bp.purpose),
    cardCount: positions.length,
    difficulty: bp.difficulty,
    positions,
    relationships: buildLinearRelationships(bp.id, positions),
    drawingOrder: positions.map((p) => p.drawingOrder),
    reversalPolicy: bp.allowsReversed ? 'user_preference' : 'upright_only',
    allowsReversed: bp.allowsReversed,
    interpretationMethod: makeLocalizedV4({
      ru: 'Последовательное чтение позиций с учётом баланса стихий и доли Старших Арканов.',
      uk: 'Послідовне читання позицій з урахуванням балансу стихій та частки Старших Арканів.',
    }),
    recommendedQuestions: [
      makeLocalizedV4({
        ru: `Что важно понять через расклад «${bp.name.ru}»?`,
        uk: `Що важливо зрозуміти через розклад «${bp.name.uk}»?`,
      }),
    ],
    timeHorizon: bp.timeHorizon,
    limitations: makeLocalizedV4(
      bp.limitations ?? {
        ru: 'Символический инструмент рефлексии; не заменяет личную ответственность и профильных специалистов.',
        uk: 'Символічний інструмент рефлексії; не замінює особисту відповідальність і профільних фахівців.',
      }
    ),
    sourceRefs: bp.sourceRefs,
    supportedPeriods: bp.supportedPeriods,
    supportedContexts: bp.supportedContexts,
  };
}

export interface LoadedSpreadsV4 {
  spreads: SpreadV4[];
  byId: Record<string, SpreadV4>;
}

const spreadsV4Cache = createAsyncCache<LoadedSpreadsV4>(async () => {
  const expansion = await loadExpansionModule();
  const spreads: SpreadV4[] = [
    ...expansion.spreads.map(convertExpansionSpread),
    ...CUSTOM_BLUEPRINTS.map(buildCustomSpread),
  ];
  return {
    spreads,
    byId: Object.fromEntries(spreads.map((s) => [s.id, s])),
  };
});

export function getSpreadsV4Cache() {
  return spreadsV4Cache;
}

export async function loadSpreadsV4(): Promise<SpreadV4[]> {
  return (await spreadsV4Cache.load()).spreads;
}

export async function loadSpreadsV4ById(): Promise<Record<string, SpreadV4>> {
  return (await spreadsV4Cache.load()).byId;
}

const CATEGORY_TO_LEGACY_SLUG: Record<SpreadCategoryV4, SpreadCategorySlug> = {
  universal: 'general',
  love: 'love',
  career: 'career',
  finance: 'finance',
  family: 'family',
  friendship: 'friendship',
  creativity: 'creativity',
  self_discovery: 'self',
  psychology: 'psychology',
  spirituality: 'spirituality',
  choices: 'choices',
  life_changes: 'life_changes',
  wellbeing: 'wellbeing',
};

export function toLegacyRuntimeSpread(s: SpreadV4): Spread {
  const categorySlugs: SpreadCategorySlug[] = [
    CATEGORY_TO_LEGACY_SLUG[s.category],
    ...(s.secondaryCategories ?? []).map((c) => CATEGORY_TO_LEGACY_SLUG[c]),
  ];
  return {
    id: s.id,
    slug: s.slug,
    version: s.version,
    categorySlugs: Array.from(new Set(categorySlugs)),
    supportedPeriods: s.supportedPeriods,
    supportedContexts: s.supportedContexts,
    scenario: 'self',
    cardCount: s.cardCount,
    allowReversed: s.allowsReversed,
    name: toSimpleLocalizedText(s.name),
    shortDescription: toSimpleLocalizedText(s.description),
    purpose: toSimpleLocalizedText(s.purpose),
    methodology: toSimpleLocalizedText(s.interpretationMethod),
    sourceAttribution: s.sourceRefs.join(' · '),
    positions: s.positions.map((pos) => ({
      id: pos.id,
      key: pos.key,
      sortOrder: pos.drawingOrder,
      name: toSimpleLocalizedText(pos.name),
      description: toSimpleLocalizedText(pos.description),
    })),
  };
}

const solarCentralPosition: SpreadPositionV4 = {
  id: 'solar-center',
  key: 'solar_year_theme',
  role: 'year_central_theme',
  drawingOrder: 1,
  name: makeLocalizedV4({
    ru: 'Центральная карта — тема персонального года',
    uk: 'Центральна карта — тема персонального року',
    en: 'Central Card — Personal Year Theme',
  }),
  description: makeLocalizedV4({
    ru: 'Сквозной урок, главная энергия и вектор всего вашего персонального года от дня рождения до следующего дня рождения.',
    uk: 'Наскрізний урок, головна енергія та вектор усього вашого персонального року.',
    en: 'Overarching lesson and vector of your birthday-to-birthday personal year.',
  }),
};

const solarMonthPositions: SpreadPositionV4[] = Array.from({ length: 12 }, (_, idx) => {
  const num = idx + 1;
  return {
    id: `solar-m-${num}`,
    key: `solar_month_${num}`,
    role: `personal_month_${num}`,
    drawingOrder: num + 1,
    name: makeLocalizedV4({
      ru: `Персональный месяц ${num}`,
      uk: `Персональний місяць ${num}`,
      en: `Personal Month ${num}`,
    }),
    description: makeLocalizedV4({
      ru: `Фокус, события и внутренняя задача ${num}-го персонального месяца от дня рождения.`,
      uk: `Фокус, події та внутрішнє завдання ${num}-го персонального місяця від дня народження.`,
      en: `Focus and lesson for personal month ${num} after your birthday.`,
    }),
  };
});

const solarAllPositions: SpreadPositionV4[] = [solarCentralPosition, ...solarMonthPositions];

export const SOLAR_MODEL_V4: SolarModel = {
  id: 'solar-arcana-13',
  version: 'arcana-solar-1.0',
  name: makeLocalizedV4({
    ru: 'Соляр ARCANA (13 карт)',
    uk: 'Соляр ARCANA (13 карт)',
    en: 'ARCANA Solar (13 Cards)',
  }),
  description: makeLocalizedV4({
    ru: 'Авторская рабочая таро-методика персонального года: 1 центральная карта года и 12 карт персональных месяцев от одного дня рождения до следующего.',
    uk: 'Авторська робоча таро-методика персонального року: 1 центральна карта року та 12 карт персональних місяців від дня народження до наступного.',
    en: 'ARCANA 13-card Personal Year Tarot model: 1 central year card + 12 personal months counted from birthday to birthday.',
  }),
  disclaimer: makeLocalizedV4({
    ru: 'Это таро-модель ARCANA, а не астрологический соляр и не расклад на 12 домов: точное время и место рождения не требуются.',
    uk: 'Це таро-модель ARCANA, а не астрологічний соляр і не розклад на 12 домів: точний час і місце народження не потрібні.',
    en: 'ARCANA Tarot model, distinct from astrological solar return charts and 12-house spreads; birth time and location are not required.',
  }),
  cycleDefinition: 'birthday_to_birthday_personal_year',
  requiresBirthTimeOrPlace: false,
  cardCount: 13,
  positions: solarAllPositions,
  relationships: solarMonthPositions.map((mPos, idx) => ({
    id: `solar-rel-${idx + 1}`,
    fromPositionId: solarCentralPosition.id,
    toPositionId: mPos.id,
    relationshipType: 'contextualizes',
    description: makeLocalizedV4({
      ru: `Центральная карта года задаёт общий фон для ${idx + 1}-го персонального месяца.`,
      uk: `Центральна карта року задає загальний фон для ${idx + 1}-го персонального місяця.`,
    }),
  })),
  synthesisRulesSummary: makeLocalizedV4({
    ru: 'Соляр синтезируется с учётом центральной темы года, парных сочетаний месяцев, баланса стихий, доли Старших Арканов и динамики перевёрнутых положений.',
    uk: 'Соляр синтезується з урахуванням центральної теми року, парних поєднань місяців, балансу стихій і частки Старших Арканів.',
  }),
  claimRefs: ['claim-solar-arcana-methodology'],
};

export const MANIFEST_V4: KnowledgePackageManifest = {
  packageId: 'arcana-knowledge-package-v4',
  packageVersion: '4.2.0',
  schemaVersion: 'https://json-schema.org/draft/2020-12/schema',
  name: 'ARCANA Knowledge Package v4.2',
  description:
    'Modular Tarot encyclopedia integrating 78 cards, 8 distinct traditions, v4.1 tradition supplement (490 source-grounded entries), and v4.2 encyclopedia depth (3,424 thematic contexts, 334 iconography elements, 134 enriched & Minor Jungian psychology profiles, 262 tradition correspondences, and 60 curated combinations + AST dynamic rules).',
  supportedLocales: ['ru', 'uk', 'en'],
  createdAt: '2026-12-07T00:00:00Z',
  updatedAt: '2026-12-10T00:00:00Z',
  modules: [
    { id: 'cards', path: 'src/data/knowledge/cardsV4.ts', version: '4.0.0', required: true, recordCount: 78 },
    { id: 'traditions', path: 'src/data/knowledge/traditionsAndDecks.ts', version: '4.1.0', required: true, recordCount: 8 },
    { id: 'interpretations', path: 'src/data/knowledge/interpretationsV4.ts', version: '4.2.0', required: true },
    {
      id: 'supplement_v4_1',
      path: 'public/assets/aistudio/card_interpretation_supplement_3baf6760.json',
      version: '4.1.0',
      required: true,
      recordCount: 490,
    },
    {
      id: 'thematic_interpretations_v4_2',
      path: 'public/assets/aistudio/thematic_interpretations_7c12996e.json',
      version: '4.2.0',
      required: true,
      recordCount: 3424,
    },
    {
      id: 'visual_symbolism_v4_2',
      path: 'public/assets/aistudio/visual_symbolism_365cbf43.json',
      version: '4.2.0',
      required: true,
      recordCount: 334,
    },
    {
      id: 'psychology_profiles_v4_2',
      path: 'public/assets/aistudio/psychology_profiles_01325e62.json',
      version: '4.2.0',
      required: true,
      recordCount: 134,
    },
    {
      id: 'tradition_correspondences_v4_2',
      path: 'public/assets/aistudio/tradition_correspondences_19e65d7c.json',
      version: '4.2.0',
      required: true,
      recordCount: 262,
    },
    {
      id: 'card_combinations_v4_2',
      path: 'public/assets/aistudio/card_combinations_bbc30f8f.json',
      version: '4.2.0',
      required: true,
      recordCount: 60,
    },
    { id: 'correspondences_psych_symbols', path: 'src/data/knowledge/correspondencesAndPsychology.ts', version: '4.2.0', required: true },
    { id: 'spreads_solar', path: 'src/data/knowledge/spreadsV4.ts', version: '4.2.0', required: true, recordCount: CUSTOM_BLUEPRINTS.length + 7 },
    { id: 'synthesis_ast', path: 'src/engine/synthesis/astSynthesis.ts', version: '4.2.0', required: true },
    { id: 'expansion_module', path: 'public/assets/aistudio/ARCANA_Module_Data_8415bd0e.md', version: '1.1.0', required: true },
    { id: 'core_library', path: 'public/assets/aistudio/tarot-library-arcana_dfde446d.json', version: '1.0.0', required: true, recordCount: 78 },
  ],
};
