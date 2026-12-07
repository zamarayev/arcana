import type { Deck, Tradition, TraditionId } from '../../domain/types/knowledge';
import { makeLocalizedV4 } from './localization';

export const TRADITIONS: Tradition[] = [
  {
    id: 'arcana_editorial',
    name: makeLocalizedV4({
      ru: 'ARCANA Editorial',
      uk: 'ARCANA Editorial',
      en: 'ARCANA Editorial',
    }),
    category: 'editorial_system',
    historicalPeriod: '2026',
    supportsReversed: true,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Основная авторская система ARCANA: ясный современный язык, бережная психологическая глубина, практические советы и синтез стихий.',
      uk: 'Основна авторська система ARCANA: ясна сучасна мова, дбайлива психологічна глибина, практичні поради та синтез стихій.',
      en: 'Primary ARCANA system: clear contemporary framing, grounded practical advice, and elemental synthesis.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Использует порядок Сила (VIII) / Справедливость (XI), поддерживает прямые и перевёрнутые карты без фатализма.',
      uk: 'Використовує порядок Сила (VIII) / Справедливість (XI), підтримує прямі та перевернуті карти без фаталізму.',
      en: 'Uses Strength VIII / Justice XI ordering and non-fatalistic upright & reversed readings.',
    }),
    sourceRefs: ['src-arcana-library-v1', 'src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
  },
  {
    id: 'rws',
    name: makeLocalizedV4({
      ru: 'Райдер — Уэйт — Смит (RWS)',
      uk: 'Райдер — Вейт — Сміт (RWS)',
      en: 'Rider–Waite–Smith (RWS)',
    }),
    category: 'historical_tarot',
    historicalPeriod: '1909–1910',
    supportsReversed: true,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Классическая иллюстрированная традиция Артура Уэйта и Памелы Колман-Смит с сюжетными сценами на всех 56 Младших Арканах.',
      uk: 'Класична ілюстрована традиція Артура Вейта та Памели Колман-Сміт із сюжетними сценами на всіх 56 Молодших Арканах.',
      en: 'Illustrated 1909–1910 tradition by A. E. Waite and Pamela Colman Smith with full scenic Minor Arcana.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Исторически связана с Golden Dawn, но не тождественна ей: Уэйт изменил ряд позиций (Сила VIII, Справедливость XI) и переосмыслил сюжеты карт.',
      uk: 'Історично пов’язана з Golden Dawn, але не тотожна їй: Вейт змінив низку позицій (Сила VIII, Справедливість XI) і переосмислив сюжети.',
      en: 'Historically connected to Golden Dawn yet distinct: Waite placed Strength at VIII and Justice at XI and revised scenic iconography.',
    }),
    sourceRefs: ['src-waite-1910'],
  },
  {
    id: 'golden_dawn',
    name: makeLocalizedV4({
      ru: 'Золотая Заря (Golden Dawn)',
      uk: 'Золота Зоря (Golden Dawn)',
      en: 'Golden Dawn',
    }),
    category: 'esoteric_order',
    historicalPeriod: '1888–1903',
    supportsReversed: false,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Каббалистико-герметическая система соответствий Сефирот, путей Древа Жизни, букв иврита и 36 астрологических деканов.',
      uk: 'Кабалістико-герметична система відповідностей Сефірот, шляхів Дерева Життя, літер івриту та 36 астрологічних деканів.',
      en: 'Hermetic Kabbalistic attribution system linking Sephiroth, Tree of Life paths, Hebrew letters, and 36 zodiacal decans.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Справедливость VIII (Lamed), Сила XI (Teth), Император — Heh, Звезда — Tzaddi. Взаимовлияние карт определяется стихийными достоинствами, а не перевёртыванием.',
      uk: 'Справедливість VIII (Lamed), Сила XI (Teth), Імператор — Heh, Зірка — Tzaddi. Взаємодія карт визначається стихійними гідностями.',
      en: 'Justice VIII (Lamed), Strength XI (Teth), Emperor (Heh), Star (Tzaddi); uses elemental dignities rather than card reversals.',
    }),
    sourceRefs: ['src-golden-dawn-regardie'],
  },
  {
    id: 'marseille',
    name: makeLocalizedV4({
      ru: 'Марсельское Таро',
      uk: 'Марсельське Таро',
      en: 'Tarot de Marseille',
    }),
    category: 'historical_tarot',
    historicalPeriod: 'XVII–XVIII вв.',
    supportsReversed: false,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Европейская гравюрная традиция с несюжетными числовыми Младшими Арканами, ориентированная на геометрию, числа и композицию взглядов.',
      uk: 'Європейська гравюрна традиція з несюжетними числовими Молодшими Арканами, орієнтована на геометрію, числа та напрямок поглядів.',
      en: 'Historical woodcut lineage featuring non-scenic pip cards, read via number geometry, suit symbolism, and figure gaze.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Justice (VIII) / Force (XI). Не использует эзотерические деканы и буквенные соответствия Golden Dawn.',
      uk: 'Justice (VIII) / Force (XI). Не використовує езотеричні декани й літерні відповідності Golden Dawn.',
      en: 'Keeps Justice VIII and Force XI without Golden Dawn Hebrew/decan tables.',
    }),
    sourceRefs: ['src-marseille-converse'],
  },
  {
    id: 'thoth',
    name: makeLocalizedV4({
      ru: 'Таро Тота (Thoth)',
      uk: 'Таро Тота (Thoth)',
      en: 'Thoth',
    }),
    category: 'esoteric_order',
    historicalPeriod: '1938–1944',
    supportsReversed: false,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Самостоятельная телемитско-герметическая система Алистера Кроули и Фриды Харрис с собственными названиями карт и перестановкой Tzaddi/Heh.',
      uk: 'Самостійна телемітсько-герметична система Алістера Кроулі та Фріди Гарріс із власними назвами карт і перестановкою Tzaddi/Heh.',
      en: 'Aleister Crowley and Frieda Harris system featuring distinct titles and the Tzaddi/Heh attribution swap.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Император — Tzaddi, Звезда — Heh; Маг (The Magus), Справедливость (Adjustment VIII), Сила (Lust XI). Перевёрнутые карты в классической практике Тота не применяются.',
      uk: 'Імператор — Tzaddi, Зірка — Heh; Adjustment (VIII), Lust (XI). Перевернуті карти у класичній практиці Тота не застосовуються.',
      en: 'Swaps Tzaddi (Emperor) and Heh (Star), renames cards (Adjustment VIII, Lust XI), and omits card reversals.',
    }),
    sourceRefs: ['src-crowley-thoth-1944'],
  },
  {
    id: 'etteilla',
    name: makeLocalizedV4({
      ru: 'Эттейла (Etteilla)',
      uk: 'Еттейла (Etteilla)',
      en: 'Etteilla',
    }),
    category: 'historical_tarot',
    historicalPeriod: '1783–1791',
    supportsReversed: true,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Первая систематизированная гадательная школа Таро XVIII века (Жан-Батист Алльетт) с акцентом на прямые и перевёрнутые значения.',
      uk: 'Перша систематизована ворожильна школа Таро XVIII століття (Жан-Батист Альєтт) з акцентом на прямі та перевернуті значення.',
      en: '18th-century divinatory method created by Jean-Baptiste Alliette, distinct from later 19th-century French occult schools.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Исторически отдельная ветвь с оригинальной реорганизацией последовательности Старших Арканов.',
      uk: 'Історично окрема гілка з оригінальною реорганізацією послідовності Старших Арканів.',
      en: 'Maintains Etteilla’s independent numbering and upright/reversed lexicon.',
    }),
    sourceRefs: ['src-etteilla-1783'],
  },
  {
    id: 'french_occult',
    name: makeLocalizedV4({
      ru: 'Французская оккультная школа',
      uk: 'Французька окультна школа',
      en: 'French Occult',
    }),
    category: 'esoteric_order',
    historicalPeriod: '1856–1909',
    supportsReversed: false,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Традиция Элифаса Леви и Папюса, объединившая Старшие Арканы с алфавитом иврита до и независимо от британской Golden Dawn.',
      uk: 'Традиція Еліфаса Леві та Папюса, що поєднала Старші Аркани з алфавітом івриту незалежно від британської Golden Dawn.',
      en: '19th-century lineage of Éliphas Lévi and Papus linking Major Arcana with Hebrew letters independently of Golden Dawn.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Не объединяется с Эттейлой и Golden Dawn; например, Шут в ряде схем Папюса соотнесён с Шин (а не Алеф).',
      uk: 'Не об’єднується з Еттейлою та Golden Dawn; наприклад, Блазень у низці схем Папюса зіставлений із Шин (а не Алеф).',
      en: 'Distinct from Etteilla and Golden Dawn; for instance, Papus places The Fool at Shin rather than Aleph.',
    }),
    sourceRefs: ['src-french-occult-levi-papus'],
  },
  {
    id: 'jungian_lens',
    name: makeLocalizedV4({
      ru: 'Юнгианская оптика (Jungian Lens)',
      uk: 'Юнгіанська оптика (Jungian Lens)',
      en: 'Jungian Lens',
    }),
    category: 'psychological_lens',
    historicalPeriod: 'XX–XXI вв.',
    supportsReversed: true,
    isPsychologicalLens: true,
    description: makeLocalizedV4({
      ru: 'Современная психологическая оптика чтения символов через архетипы, Персону, Тень, Аниму/Анимус и процесс индивидуации.',
      uk: 'Сучасна психологічна оптика читання символів через архетипи, Персону, Тінь, Аніму/Анімус та процес індивідуації.',
      en: 'Modern psychological reading lens focusing on archetypes, Shadow work, and individuation rather than historical divination.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Не является исторической школой Таро или клиническим тестом; используется как инструмент бережной саморефлексии.',
      uk: 'Не є історичною школою Таро або клінічним тестом; використовується як інструмент дбайливої саморефлексії.',
      en: 'Not a historical tarot school or clinical diagnostic tool; offered strictly as a reflective symbolic metaphor.',
    }),
    sourceRefs: ['src-jung-archetypes', 'src-arcana-expansion-v1'],
  },
];

export const TRADITIONS_BY_ID: Record<TraditionId, Tradition> = Object.fromEntries(
  TRADITIONS.map((t) => [t.id, t])
) as Record<TraditionId, Tradition>;

export const DECKS: Deck[] = [
  {
    id: 'deck_arcana_rws',
    name: makeLocalizedV4({
      ru: 'ARCANA RWS Edition',
      uk: 'ARCANA RWS Edition',
      en: 'ARCANA RWS Edition',
    }),
    traditionId: 'arcana_editorial',
    creator: 'ARCANA (по мотивам Rider–Waite–Smith)',
    year: 2026,
    license: 'Требует документальной проверки (ассеты AI Studio)',
    description: makeLocalizedV4({
      ru: 'Базовая визуальная колода приложения ARCANA с классическими сюжетами традиции Райдера — Уэйта — Смит.',
      uk: 'Базова візуальна колода застосунку ARCANA з класичними сюжетами традиції Райдера — Вейта — Сміт.',
      en: 'Default visual deck in ARCANA based on Rider–Waite–Smith scenic structure.',
    }),
  },
  {
    id: 'deck_rws_1909',
    name: makeLocalizedV4({
      ru: 'Rider–Waite–Smith (1909)',
      uk: 'Rider–Waite–Smith (1909)',
      en: 'Rider–Waite–Smith (1909)',
    }),
    traditionId: 'rws',
    creator: 'Arthur Edward Waite & Pamela Colman Smith',
    year: 1909,
    license: 'Public Domain (original 1909 US publication)',
    description: makeLocalizedV4({
      ru: 'Исторический эталон иллюстрированного Таро с сюжетными Младшими Арканами.',
      uk: 'Історичний еталон ілюстрованого Таро із сюжетними Молодшими Арканами.',
      en: 'Historical 1909 illustrated deck by A. E. Waite and Pamela Colman Smith.',
    }),
  },
  {
    id: 'deck_marseille_conver',
    name: makeLocalizedV4({
      ru: 'Tarot de Marseille (Conver 1760)',
      uk: 'Tarot de Marseille (Conver 1760)',
      en: 'Tarot de Marseille (Conver 1760)',
    }),
    traditionId: 'marseille',
    creator: 'Nicolas Conver',
    year: 1760,
    license: 'Public Domain (historical woodcut)',
    description: makeLocalizedV4({
      ru: 'Классическая марсельская колода с геометрическими числовыми мастями.',
      uk: 'Класична марсельська колода з геометричними числовими мастями.',
      en: 'Classic Nicolas Conver Marseille woodcut edition.',
    }),
  },
  {
    id: 'deck_thoth_harris',
    name: makeLocalizedV4({
      ru: 'Thoth Tarot (Crowley / Harris)',
      uk: 'Таро Тота (Кроулі / Гарріс)',
      en: 'Thoth Tarot (Crowley / Harris)',
    }),
    traditionId: 'thoth',
    creator: 'Aleister Crowley & Lady Frieda Harris',
    year: 1944,
    license: 'Reference metadata only',
    description: makeLocalizedV4({
      ru: 'Символическая колода с телемитской геометрией и подписями астрологических соответствий.',
      uk: 'Символічна колода з телемітською геометрією та підписами астрологічних відповідностей.',
      en: 'Crowley & Harris deck featuring Thoth titles and astrological sigils.',
    }),
  },
];

export const DECKS_BY_ID: Record<string, Deck> = Object.fromEntries(
  DECKS.map((d) => [d.id, d])
);
