import type { SynthesisRule } from '../../domain/types/knowledge';
import { loadRawTarotLibrary } from '../tarotLibrary';
import { createAsyncCache } from './asyncCache';
import { loadCardsV4, resolveCardIdFromLoaded } from './cardsV4';
import { makeLocalizedV4 } from './localization';
import { buildV42SynthesisRules } from './v42Loaders';

interface RawKeyCombination {
  cards: [string, string];
  theme: { ru: string; uk: string };
  meaning: { ru: string; uk: string };
}

const DYNAMIC_RULES: SynthesisRule[] = [
  {
    id: 'rule-major-ratio-0',
    kind: 'dynamic_rule',
    interactionType: 'resource_limitation',
    priority: 85,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'eq', field: 'majorCount', value: 0 },
    theme: makeLocalizedV4({
      ru: 'Фокус на бытовых и управляемых шагах (0 Старших Арканов)',
      uk: 'Фокус на побутових і керованих кроках (0 Старших Арканів)',
      en: 'Everyday Practical Scope (0 Major Arcana)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Отсутствие Старших Арканов говорит о повседневной, локальной ситуации: исход в высокой степени зависит от ваших текущих решений и привычек.',
      uk: 'Відсутність Старших Арканів свідчить про повсякденну ситуацію, результат якої залежить насамперед від ваших поточних рішень.',
      en: 'With no Major Arcana present, the situation stays grounded in everyday choices and practical habits.',
    }),
    advice: makeLocalizedV4({
      ru: 'Наводите порядок в простых, конкретных действиях без драматизации масштаба.',
      uk: 'Наводьте лад у простих і конкретних діях без зайвої драматизації.',
      en: 'Focus on concrete adjustments rather than waiting for external fate.',
    }),
    claimRefs: ['claim-editorial-core'],
  },
  {
    id: 'rule-major-ratio-1-2',
    kind: 'dynamic_rule',
    interactionType: 'development',
    priority: 85,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'majorCount', value: 1 },
        { op: 'lte', field: 'majorCount', value: 2 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Баланс судьбоносных узлов и личных решений (1–2 Старших Аркана)',
      uk: 'Баланс доленосних вузлів і особистих рішень (1–2 Старших Аркани)',
      en: 'Balanced Archetypal Focus (1–2 Major Arcana)',
    }),
    explanation: makeLocalizedV4({
      ru: 'В раскладе присутствует 1–2 ключевых урока, встроенных в ткань повседневных событий и личной инициативы.',
      uk: 'У розкладі є 1–2 ключові уроки, вплетені у тканину щоденних подій і вашої ініціативи.',
      en: 'One or two archetypal themes anchor the reading while leaving ample room for tactical agency.',
    }),
    advice: makeLocalizedV4({
      ru: 'Отнеситесь к Старшим Арканам как к главной теме периода, а к Младшим — как к инструментам её реализации.',
      uk: 'Сприймайте Старші Аркани як головну тему періоду, а Молодші — як інструменти її втілення.',
      en: 'Treat the Major cards as the core theme and Minor cards as your working tools.',
    }),
    claimRefs: ['claim-editorial-core'],
  },
  {
    id: 'rule-major-ratio-3-plus',
    kind: 'dynamic_rule',
    interactionType: 'transition',
    priority: 95,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'majorCount', value: 3 },
    theme: makeLocalizedV4({
      ru: 'Порог глубокого жизненного перехода (3+ Старших Арканов)',
      uk: 'Поріг глибокого життєвого переходу (3+ Старших Арканів)',
      en: 'Deep Archetypal Turning Point (3+ Major Arcana)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Высокая плотность Старших Арканов подчёркивает долгосрочный поворот ценностей, идентичности и жизненного курса.',
      uk: 'Висока концентрація Старших Арканів вказує на довгостроковий перегляд цінностей і життєвого курсу.',
      en: 'A concentration of Major Arcana marks a pivotal long-term shift in direction and values.',
    }),
    advice: makeLocalizedV4({
      ru: 'Не торопите быстрые развязки: дайте себе время осмыслить долгосрочный смысл перемен.',
      uk: 'Не квапте швидкі розв’язки: дайте собі час осмислити довгостроковий сенс змін.',
      en: 'Avoid rushing quick fixes; respect the wider cycle unfolding.',
    }),
    claimRefs: ['claim-editorial-core'],
  },
  {
    id: 'rule-element-fire-dominant',
    kind: 'dynamic_rule',
    interactionType: 'reinforcement',
    priority: 80,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'fireCount', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Усиление стихии Огня (импульс и воля)',
      uk: 'Посилення стихії Вогню (імпульс і воля)',
      en: 'Fire Dominance (Momentum & Will)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Преобладание Огня ускоряет процессы, поднимает энтузиазм и требует прямых решений, но может приводить к поспешности.',
      uk: 'Переважання Вогню прискорює процеси, підсилює ентузіазм, але підвищує ризик поспішності.',
      en: 'Strong Fire accelerates action and drive, while asking for patience against burnout.',
    }),
    advice: makeLocalizedV4({
      ru: 'Направьте энергию в один главный приоритет, чтобы не распылиться.',
      uk: 'Спрямуйте енергію в один головний пріоритет, щоб не розпорошитися.',
      en: 'Channel this spark into one clear priority before acting.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-element-water-dominant',
    kind: 'dynamic_rule',
    interactionType: 'inner_conflict',
    priority: 80,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'waterCount', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Глубокий эмоциональный поток (доминирование Воды)',
      uk: 'Глибокий емоційний потік (домінування Води)',
      en: 'Water Dominance (Emotional Depth)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Сильная стихия Воды смещает центр тяжести в чувства, привязанности, эмпатию и внутренние переживания.',
      uk: 'Сильна стихія Води зміщує центр ваги в почуття, прив’язаності, емпатію та внутрішні переживання.',
      en: 'Strong Water centers the spread around feelings, intuition, and relational resonance.',
    }),
    advice: makeLocalizedV4({
      ru: 'Отделяйте реальные факты от тревожных ожиданий и берегите эмоциональные границы.',
      uk: 'Відокремлюйте факти від тривожних очікувань і бережіть емоційні межі.',
      en: 'Separate felt intuition from projection and maintain healthy emotional boundaries.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-element-air-dominant',
    kind: 'dynamic_rule',
    interactionType: 'cause_effect',
    priority: 80,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'airCount', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Высокая ментальная нагрузка (доминирование Воздуха)',
      uk: 'Високе ментальне навантаження (домінування Повітря)',
      en: 'Air Dominance (Analysis & Discourse)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Стихия Воздуха акцентирует анализ, переговоры, сомнения и поиск честной ясности.',
      uk: 'Стихія Повітря акцентує аналіз, переговори, сумніви та пошук чесної ясності.',
      en: 'Strong Air emphasizes analysis, communication, and clearing mental fog.',
    }),
    advice: makeLocalizedV4({
      ru: 'Проверьте, не заменяет ли бесконечное обдумывание один ясный разговор или шаг.',
      uk: 'Перевірте, чи не підміняє нескінченне обдумування одну ясну розмову або дію.',
      en: 'Avoid overthinking; translate clarity into one concrete conversation or decision.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-element-earth-dominant',
    kind: 'dynamic_rule',
    interactionType: 'complement',
    priority: 80,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'earthCount', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Практическая устойчивость (доминирование Земли)',
      uk: 'Практична стійкість (домінування Землі)',
      en: 'Earth Dominance (Tangible Grounding)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Земля делает упор на ресурсы, здоровье, быт, финансы и последовательное строительство результата.',
      uk: 'Земля робить акцент на ресурсах, здоров’ї, побуті, фінансах і послідовній роботі.',
      en: 'Strong Earth grounds the reading in routines, resources, health, and steady progress.',
    }),
    advice: makeLocalizedV4({
      ru: 'Опирайтесь на измеримые шаги, бюджет и регулярный режим.',
      uk: 'Спирайтеся на вимірювані кроки, бюджет і регулярний режим.',
      en: 'Trust measurable progress, steadiness, and tangible routines.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-fire-water-tension',
    kind: 'dynamic_rule',
    interactionType: 'contradiction',
    priority: 75,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'fireCount', value: 1 },
        { op: 'gte', field: 'waterCount', value: 1 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Напряжение между импульсом и чувствами (Огонь + Вода)',
      uk: 'Напруга між імпульсом і почуттями (Вогонь + Вода)',
      en: 'Fire & Water Tension (Drive vs Emotion)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Огонь стремится действовать немедленно, тогда как Вода просит бережности и эмоционального созревания.',
      uk: 'Вогонь прагне діяти негайно, тоді як Вода просить дбайливості й емоційного дозрівання.',
      en: 'Fire pushes for bold action while Water asks for sensitivity and emotional pacing.',
    }),
    advice: makeLocalizedV4({
      ru: 'Согласуйте смелый шаг с внутренним комфортом, чтобы энтузиазм не превратился в конфликт.',
      uk: 'Узгодьте сміливий крок із внутрішнім комфортом, щоб ентузіазм не спричинив конфлікт.',
      en: 'Pair courage with empathy so momentum does not burn emotional bridges.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-missing-element-blindspot',
    kind: 'dynamic_rule',
    interactionType: 'obstacle',
    priority: 72,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'cardCount', value: 3 },
        { op: 'gte', field: 'missingElementCount', value: 1 },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Слепая зона отсутствующей стихии',
      uk: 'Сліпа зона відсутньої стихії',
      en: 'Missing Element Blind-Spot',
    }),
    explanation: makeLocalizedV4({
      ru: 'В раскладе представлена не вся палитра стихий: недостающий элемент указывает на аспект ситуации, который легко упустить из вида.',
      uk: 'У розкладі представлена не вся палітра стихій: відсутній елемент показує бік ситуації, який легко оминути увагою.',
      en: 'One or more elements are absent, highlighting a natural blind spot in your current approach.',
    }),
    advice: makeLocalizedV4({
      ru: 'Сознательно добавьте качество недостающей стихии (действие, чувства, анализ или заземление).',
      uk: 'Свідомо додайте якість відсутньої стихії (дію, почуття, аналіз або заземлення).',
      en: 'Consciously invite the missing quality—action, empathy, clarity, or grounding.',
    }),
    claimRefs: ['claim-arcana-expansion-rules'],
  },
  {
    id: 'rule-sequential-numbers',
    kind: 'dynamic_rule',
    interactionType: 'development',
    priority: 70,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'eq', field: 'hasSequentialNumbers', value: true },
    theme: makeLocalizedV4({
      ru: 'Последовательный рост (числовая прогрессия)',
      uk: 'Послідовне зростання (числова прогресія)',
      en: 'Sequential Number Progression',
    }),
    explanation: makeLocalizedV4({
      ru: 'Карты образуют последовательность чисел — процесс развивается поэтапно, перескакивать через ступень сейчас не стоит.',
      uk: 'Карти утворюють числову послідовність — процес розвивається поетапно, перестрибувати щаблі не варто.',
      en: 'Adjacent numbers reveal a step-by-step unfolding where pacing matters.',
    }),
    advice: makeLocalizedV4({
      ru: 'Двигайтесь от текущей ступени к следующей по порядку, закрепляя результат.',
      uk: 'Рухайтеся від поточного щабля до наступного за чергою, закріплюючи результат.',
      en: 'Respect the natural order of steps without skipping foundational stages.',
    }),
    claimRefs: ['claim-numerology-editorial'],
  },
  {
    id: 'rule-repeated-ranks',
    kind: 'dynamic_rule',
    interactionType: 'compensation',
    priority: 74,
    applicableTraditions: 'all',
    applicableContexts: 'all',
    condition: { op: 'gte', field: 'repeatedRankMax', value: 2 },
    theme: makeLocalizedV4({
      ru: 'Повторяющийся ранг — усиленный структурный акцент',
      uk: 'Повторюваний ранг — посилений структурний акцент',
      en: 'Repeated Rank Resonance',
    }),
    explanation: makeLocalizedV4({
      ru: 'Несколько карт одного достоинства или числа подчёркивают сквозной повторяющийся мотив и точку компенсации.',
      uk: 'Кілька карт одного рангу або числа підкреслюють наскрізний мотив і точку компенсації.',
      en: 'Multiple cards of the same rank amplify a shared structural pattern across domains.',
    }),
    advice: makeLocalizedV4({
      ru: 'Обратите внимание, что одна и та же внутренняя стратегия проявляется сразу в нескольких сферах.',
      uk: 'Зверніть увагу, що одна й та сама стратегія проявляється одразу в кількох сферах.',
      en: 'Notice how the same pattern repeats across more than one area of life.',
    }),
    claimRefs: ['claim-numerology-editorial'],
  },
  {
    id: 'rule-high-reversals',
    kind: 'dynamic_rule',
    interactionType: 'inner_conflict',
    priority: 78,
    applicableTraditions: ['arcana_editorial', 'rws', 'etteilla'],
    applicableContexts: 'all',
    condition: {
      op: 'and',
      args: [
        { op: 'gte', field: 'reversedCount', value: 2 },
        { op: 'neq', field: 'traditionId', value: 'golden_dawn' },
        { op: 'neq', field: 'traditionId', value: 'thoth' },
      ],
    },
    theme: makeLocalizedV4({
      ru: 'Внутреннее торможение или скрытая перестройка',
      uk: 'Внутрішнє гальмування або прихована перебудова',
      en: 'Internalized Energy (Multiple Reversals)',
    }),
    explanation: makeLocalizedV4({
      ru: 'Несколько перевёрнутых карт указывают не на «плохой прогноз», а на задержки, пересмотр прежних установок и внутреннюю работу до внешнего шага.',
      uk: 'Кілька перевернутих карт свідчать не про «поганий прогноз», а про затримки й необхідність внутрішнього переосмислення.',
      en: 'Multiple reversals signal internalized momentum and hidden friction needing review before external action.',
    }),
    advice: makeLocalizedV4({
      ru: 'Сначала снимите внутреннее сопротивление или невысказанное сомнение, затем ускоряйтесь.',
      uk: 'Спочатку зніміть внутрішній опір або невисловлений сумнів, а вже потім прискорюйтеся.',
      en: 'Resolve internal friction first rather than forcing immediate outer results.',
    }),
    claimRefs: ['claim-editorial-core'],
  },
];

const synthesisRulesCache = createAsyncCache<SynthesisRule[]>(async () => {
  const [rawLibrary, cardsData] = await Promise.all([
    loadRawTarotLibrary(),
    loadCardsV4(),
  ]);

  const rawCombos = rawLibrary.keyCombinations as unknown as RawKeyCombination[];
  const curatedComboRules: SynthesisRule[] = rawCombos.map((combo, index) => {
    const cardA = resolveCardIdFromLoaded(cardsData, combo.cards[0]) ?? combo.cards[0];
    const cardB = resolveCardIdFromLoaded(cardsData, combo.cards[1]) ?? combo.cards[1];
    return {
      id: `rule-combo-${index + 1}`,
      kind: 'curated_combination',
      interactionType: index % 2 === 0 ? 'reinforcement' : 'complement',
      priority: 98,
      applicableTraditions: ['arcana_editorial', 'rws'],
      applicableContexts: 'all',
      condition: {
        op: 'has_pair',
        cardA,
        cardB,
      },
      theme: makeLocalizedV4({ ru: combo.theme.ru, uk: combo.theme.uk }),
      explanation: makeLocalizedV4({ ru: combo.meaning.ru, uk: combo.meaning.uk }),
      advice: makeLocalizedV4({
        ru: 'Учитывайте связку этих двух карт как ключевой смысловой узел всего расклада.',
        uk: 'Враховуйте зв’язку цих двох карт як ключовий смисловий вузол усього розкладу.',
        en: 'Read this pair as a primary anchor shaping the surrounding positions.',
      }),
      claimRefs: ['claim-editorial-core'],
    };
  });

  return buildV42SynthesisRules([...curatedComboRules, ...DYNAMIC_RULES]);
});

export function loadSynthesisRulesV4(): Promise<SynthesisRule[]> {
  return synthesisRulesCache.load();
}
