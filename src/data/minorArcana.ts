import type { TarotCard, TarotSuit } from '../domain/types';

const SOURCE = 'Традиция Райдера — Уэйта (1909, Public Domain) · Редакция ARCANA';
const LICENSE = 'Public Domain (символика) · CC BY-SA 4.0 (тексты ARCANA)';

interface SuitMeta {
  suit: TarotSuit;
  slug: string;
  ruName: string;
  ukName: string;
  elementRu: string;
  elementUk: string;
  sphereRu: string;
  sphereUk: string;
  sortBase: number;
}

const SUITS: SuitMeta[] = [
  {
    suit: 'wands',
    slug: 'wands',
    ruName: 'Жезлов',
    ukName: 'Жезлів',
    elementRu: 'Огонь',
    elementUk: 'Вогонь',
    sphereRu: 'энергии, воли и творческого импульса',
    sphereUk: 'енергії, волі та творчого імпульсу',
    sortBase: 22,
  },
  {
    suit: 'cups',
    slug: 'cups',
    ruName: 'Кубков',
    ukName: 'Кубків',
    elementRu: 'Вода',
    elementUk: 'Вода',
    sphereRu: 'чувств, близости и интуиции',
    sphereUk: 'почуттів, близькості та інтуїції',
    sortBase: 36,
  },
  {
    suit: 'swords',
    slug: 'swords',
    ruName: 'Мечей',
    ukName: 'Мечів',
    elementRu: 'Воздух',
    elementUk: 'Повітря',
    sphereRu: 'мысли, честности и решений',
    sphereUk: 'думки, чесності та рішень',
    sortBase: 50,
  },
  {
    suit: 'pentacles',
    slug: 'pentacles',
    ruName: 'Пентаклей',
    ukName: 'Пентаклів',
    elementRu: 'Земля',
    elementUk: 'Земля',
    sphereRu: 'материи, труда и устойчивости',
    sphereUk: 'матерії, праці та стійкості',
    sortBase: 64,
  },
];

interface RankTemplate {
  number: number;
  slug: string;
  ruRank: string;
  ukRank: string;
  ruCore: string;
  ukCore: string;
  ruRev: string;
  ukRev: string;
  ruKw: string[];
  ukKw: string[];
}

const RANKS: RankTemplate[] = [
  {
    number: 1,
    slug: 'ace',
    ruRank: 'Туз',
    ukRank: 'Туз',
    ruCore: 'чистый потенциал и первый мощный импульс',
    ukCore: 'чистий потенціал і перший потужний імпульс',
    ruRev: 'задержка старта, сомнение или упущенный момент',
    ukRev: 'затримка старту, сумнів або згаяний момент',
    ruKw: ['начало', 'импульс', 'шанс'],
    ukKw: ['початок', 'імпульс', 'шанс'],
  },
  {
    number: 2,
    slug: 'two',
    ruRank: 'Двойка',
    ukRank: 'Двійка',
    ruCore: 'выбор, баланс двух направлений и первое решение',
    ukCore: 'вибір, баланс двох напрямків і перше рішення',
    ruRev: 'нерешительность, внутреннее колебание',
    ukRev: 'нерішучість, внутрішнє вагання',
    ruKw: ['выбор', 'партнёрство', 'баланс'],
    ukKw: ['вибір', 'партнерство', 'баланс'],
  },
  {
    number: 3,
    slug: 'three',
    ruRank: 'Тройка',
    ukRank: 'Трійка',
    ruCore: 'первые плоды, сотрудничество и расширение',
    ukCore: 'перші плоди, співпраця та розширення',
    ruRev: 'расхождение взглядов, замедление роста',
    ukRev: 'розбіжність поглядів, уповільнення зростання',
    ruKw: ['рост', 'сотрудничество', 'развитие'],
    ukKw: ['зростання', 'співпраця', 'розвиток'],
  },
  {
    number: 4,
    slug: 'four',
    ruRank: 'Четвёрка',
    ukRank: 'Четвірка',
    ruCore: 'опора, передышка и закрепление результата',
    ukCore: 'опора, перепочинок і закріплення результату',
    ruRev: 'застой, теснота привычных рамок',
    ukRev: 'застій, тіснота звичних рамок',
    ruKw: ['устойчивость', 'пауза', 'структура'],
    ukKw: ['стійкість', 'пауза', 'структура'],
  },
  {
    number: 5,
    slug: 'five',
    ruRank: 'Пятёрка',
    ukRank: 'П’ятірка',
    ruCore: 'проверка на прочность, спор и перестройка',
    ukCore: 'перевірка на міцність, суперечка та перебудова',
    ruRev: 'выход из кризиса, поиск компромисса',
    ukRev: 'вихід із кризи, пошук компромісу',
    ruKw: ['испытание', 'конфликт', 'сдвиг'],
    ukKw: ['випробування', 'конфлікт', 'зрушення'],
  },
  {
    number: 6,
    slug: 'six',
    ruRank: 'Шестёрка',
    ukRank: 'Шістка',
    ruCore: 'гармонизация, взаимность и признание шага',
    ukCore: 'гармонізація, взаємність і визнання кроку',
    ruRev: 'зависимость от оценки или возврат к прошлому',
    ukRev: 'залежність від оцінки або повернення до минулого',
    ruKw: ['признание', 'обмен', 'движение'],
    ukKw: ['визнання', 'обмін', 'рух'],
  },
  {
    number: 7,
    slug: 'seven',
    ruRank: 'Семёрка',
    ukRank: 'Сімка',
    ruCore: 'проверка мотивации, стойкость и выбор стратегии',
    ukCore: 'перевірка мотивації, стійкість і вибір стратегії',
    ruRev: 'перегрузка, сомнения или распыление сил',
    ukRev: 'перевантаження, сумніви або розпорошення сил',
    ruKw: ['позиция', 'оценка', 'настойчивость'],
    ukKw: ['позиція', 'оцінка', 'наполегливість'],
  },
  {
    number: 8,
    slug: 'eight',
    ruRank: 'Восьмёрка',
    ukRank: 'Вісімка',
    ruCore: 'ускорение, мастерство и глубокое вовлечение',
    ukCore: 'прискорення, майстерність і глибоке залучення',
    ruRev: 'поспешность, рутина или ощущение тупика',
    ukRev: 'поспішність, рутина або відчуття глухого кута',
    ruKw: ['мастерство', 'темп', 'фокус'],
    ukKw: ['майстерність', 'темп', 'фокус'],
  },
  {
    number: 9,
    slug: 'nine',
    ruRank: 'Девятка',
    ukRank: 'Дев’ятка',
    ruCore: 'зрелая самостоятельность и порог завершения',
    ukCore: 'зріла самостійність і поріг завершення',
    ruRev: 'усталость, тревога перед финалом',
    ukRev: 'втома, тривога перед фіналом',
    ruKw: ['опыт', 'границы', 'зрелость'],
    ukKw: ['досвід', 'межі', 'зрілість'],
  },
  {
    number: 10,
    slug: 'ten',
    ruRank: 'Десятка',
    ukRank: 'Десятка',
    ruCore: 'полнота цикла, кульминация и итог масти',
    ukCore: 'повнота циклу, кульмінація і підсумок масті',
    ruRev: 'необходимость сбросить лишнюю ношу',
    ukRev: 'необхідність скинути зайву ношу',
    ruKw: ['итог', 'полнота', 'переход'],
    ukKw: ['підсумок', 'повнота', 'перехід'],
  },
  {
    number: 11,
    slug: 'page',
    ruRank: 'Паж',
    ukRank: 'Паж',
    ruCore: 'живое любопытство, весть и первые шаги ученика',
    ukCore: 'жива допитливість, звістка та перші кроки учня',
    ruRev: 'незрелость суждений, откладывание практики',
    ukRev: 'незрілість суджень, відкладання практики',
    ruKw: ['весть', 'обучение', 'искра'],
    ukKw: ['звістка', 'навчання', 'іскра'],
  },
  {
    number: 12,
    slug: 'knight',
    ruRank: 'Рыцарь',
    ukRank: 'Лицар',
    ruCore: 'активное действие, поиск и смелое движение к цели',
    ukCore: 'активна дія, пошук і сміливий рух до мети',
    ruRev: 'поспешность, резкость или метания',
    ukRev: 'поспішність, різкість або метання',
    ruKw: ['действие', 'порыв', 'путь'],
    ukKw: ['дія', 'порив', 'шлях'],
  },
  {
    number: 13,
    slug: 'queen',
    ruRank: 'Королева',
    ukRank: 'Королева',
    ruCore: 'глубокое владение стихией изнутри, чуткость и зрелость',
    ukCore: 'глибоке володіння стихією зсередини, чуйність і зрілість',
    ruRev: 'закрытость, эмоциональный перекос или усталость',
    ukRev: 'закритість, емоційний перекіс або втома',
    ruKw: ['глубина', 'чуткость', 'влияние'],
    ukKw: ['глибина', 'чуйність', 'вплив'],
  },
  {
    number: 14,
    slug: 'king',
    ruRank: 'Король',
    ukRank: 'Король',
    ruCore: 'мастерское управление стихией во внешнем мире, авторитет',
    ukCore: 'майстерне керування стихією у зовнішньому світі, авторитет',
    ruRev: 'жёсткость, злоупотребление силой или уход от ответственности',
    ukRev: 'жорсткість, зловживання силою або уникнення відповідальності',
    ruKw: ['мастерство', 'ответственность', 'ориентир'],
    ukKw: ['майстерність', 'відповідальність', 'орієнтир'],
  },
];

function buildMinorCard(suitMeta: SuitMeta, rank: RankTemplate): TarotCard {
  const id = `${suitMeta.slug}-${rank.slug}`;
  const ruTitle = `${rank.ruRank} ${suitMeta.ruName}`;
  const ukTitle = `${rank.ukRank} ${suitMeta.ukName}`;

  const suitContextFocus = {
    wands: {
      loveRu: 'Живая искра, искренний интерес и инициатива в сближении.',
      loveUk: 'Жива іскра, щирий інтерес та ініціатива у зближенні.',
      careerRu: 'Творческий драйв, смелость заявить о своей идее.',
      careerUk: 'Творчий драйв, сміливість заявити про свою ідею.',
      financeRu: 'Активный поиск новых источников роста; избегайте азарта.',
      financeUk: 'Активний пошук нових джерел зростання; уникайте азарту.',
    },
    cups: {
      loveRu: 'Эмоциональная открытость, эмпатия и душевная близость.',
      loveUk: 'Емоційна відкритість, емпатія та душевна близькість.',
      careerRu: 'Атмосфера в коллективе и дело, приносящее вдохновение.',
      careerUk: 'Атмосфера в колективі та справа, що приносить натхнення.',
      financeRu: 'Отношение к деньгам через чувство безопасности и ценность.',
      financeUk: 'Ставлення до грошей через відчуття безпеки та цінність.',
    },
    swords: {
      loveRu: 'Важность прямого, уважительного и честного разговора.',
      loveUk: 'Важливість прямої, поважної та чесної розмови.',
      careerRu: 'Стратегия, аналитика, ясные границы и точность формулировок.',
      careerUk: 'Стратегія, аналітика, ясні межі та точність формулювань.',
      financeRu: 'Трезвый аудит цифр, договоров и условий без иллюзий.',
      financeUk: 'Тверезий аудит цифр, договорів та умов без ілюзій.',
    },
    pentacles: {
      loveRu: 'Надёжность, забота в действиях и практическое тепло.',
      loveUk: 'Надійність, турбота у діях та практичне тепло.',
      careerRu: 'Последовательный труд, качество результата и репутация.',
      careerUk: 'Послідовна праця, якість результату та репутація.',
      financeRu: 'Практическое укрепление бюджета, накопления и ценность ресурса.',
      financeUk: 'Практичне зміцнення бюджету, накопичення та цінність ресурсу.',
    },
  }[suitMeta.suit];

  return {
    id,
    slug: id,
    arcanaType: 'minor',
    suit: suitMeta.suit,
    number: rank.number,
    sortOrder: suitMeta.sortBase + rank.number - 1,
    name: { ru: ruTitle, uk: ukTitle },
    keywords: {
      ru: [...rank.ruKw, suitMeta.elementRu.toLowerCase()],
      uk: [...rank.ukKw, suitMeta.elementUk.toLowerCase()],
    },
    shortSummary: {
      ru: `${ruTitle} — ${rank.ruCore} в сфере ${suitMeta.sphereRu}.`,
      uk: `${ukTitle} — ${rank.ukCore} у сфері ${suitMeta.sphereUk}.`,
    },
    uprightMeaning: {
      ru: `Карта показывает ${rank.ruCore} через стихию ${suitMeta.elementRu}. В контексте ${suitMeta.sphereRu} сейчас важно опираться на ясность намерений и последовательные шаги.`,
      uk: `Карта показує ${rank.ukCore} через стихію ${suitMeta.elementUk}. У контексті ${suitMeta.sphereUk} зараз важливо спиратися на ясність намірів і послідовні кроки.`,
    },
    reversedMeaning: {
      ru: `В перевёрнутом положении указывает на ${rank.ruRev}. Полезно замедлиться и пересмотреть, где именно теряется баланс стихии ${suitMeta.elementRu}.`,
      uk: `У перевернутому положенні вказує на ${rank.ukRev}. Корисно сповільнитися й переглянути, де саме втрачається баланс стихії ${suitMeta.elementUk}.`,
    },
    symbolism: {
      ru: `Стихия ${suitMeta.elementRu}, ступень ${rank.number} из 14: соединяет качество ${rank.ruKw.join(', ')} с темой ${suitMeta.sphereRu}.`,
      uk: `Стихія ${suitMeta.elementUk}, щабель ${rank.number} з 14: поєднує якість ${rank.ukKw.join(', ')} із темою ${suitMeta.sphereUk}.`,
    },
    contexts: {
      love: { ru: suitContextFocus.loveRu, uk: suitContextFocus.loveUk },
      career: { ru: suitContextFocus.careerRu, uk: suitContextFocus.careerUk },
      finance: { ru: suitContextFocus.financeRu, uk: suitContextFocus.financeUk },
      self: {
        ru: `Наблюдайте, как проявляется ${rank.ruCore} в вашем внутреннем состоянии.`,
        uk: `Спостерігайте, як проявляється ${rank.ukCore} у вашому внутрішньому стані.`,
      },
    },
    sourceAttribution: SOURCE,
    license: LICENSE,
  };
}

export const MINOR_ARCANA: TarotCard[] = SUITS.flatMap((suitMeta) =>
  RANKS.map((rank) => buildMinorCard(suitMeta, rank))
);
