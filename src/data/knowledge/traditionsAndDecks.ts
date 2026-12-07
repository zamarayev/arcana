import type { Deck, Tradition, TraditionId } from '../../domain/types/knowledge';
import { makeLocalizedV4 } from './localization';

export const TRADITIONS: Tradition[] = [
  {
    id: 'arcana_editorial',
    role: 'base',
    name: makeLocalizedV4({
      ru: 'ARCANA',
      uk: 'ARCANA',
      en: 'ARCANA',
    }),
    category: 'editorial_system',
    historicalPeriod: '2026',
    supportsReversed: true,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Основная авторская система ARCANA: ясный современный язык, символика, нумерология, психология и структура карт в единой системе синтеза.',
      uk: 'Основна авторська система ARCANA: ясна сучасна мова, символіка, нумерологія, психологія та структура карт у єдиній системі синтезу.',
      en: 'Primary ARCANA editorial system: contemporary synthesis of symbolism, numerology, psychology, and card structure.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Не является копией исторического учебника Уэйта: редакция отделяет проверенные исторические факты от собственного современного синтеза.',
      uk: 'Не є копією історичного підручника Вейта: редакція відокремлює історичні факти від власного сучасного синтезу.',
      en: 'Distinct from historical RWS texts: separates verifiable historical facts from ARCANA editorial synthesis.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Использует порядок Сила (VIII) / Справедливость (XI), поддерживает прямые и перевёрнутые карты без фатализма.',
      uk: 'Використовує порядок Сила (VIII) / Справедливість (XI), підтримує прямі та перевернуті карти без фаталізму.',
      en: 'Uses Strength VIII / Justice XI ordering and non-fatalistic upright & reversed readings.',
    }),
    availableDataKinds: ['interpretation', 'correspondences', 'symbolism', 'psychology'],
    limitations: makeLocalizedV4({
      ru: 'Авторский синтез XXI века; для исторических источников используйте классическую RWS или дополнительные школы.',
      uk: 'Авторський синтез XXI століття; для історичних джерел використовуйте класичну RWS або додаткові школи.',
      en: 'Contemporary editorial synthesis; switch to Classic RWS or historical traditions for period-specific study.',
    }),
    sourceRefs: ['src-arcana-library-v1', 'src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
  },
  {
    id: 'rws',
    role: 'base',
    name: makeLocalizedV4({
      ru: 'Классика — Райдер — Уэйт — Смит (RWS)',
      uk: 'Класика — Райдер — Вейт — Сміт (RWS)',
      en: 'Classic — Rider–Waite–Smith (RWS)',
    }),
    category: 'historical_tarot',
    historicalPeriod: '1909–1910',
    supportsReversed: true,
    isPsychologicalLens: false,
    description: makeLocalizedV4({
      ru: 'Классическая иллюстрированная система Артура Уэйта и Памелы Колман-Смит (1909–1910) с сюжетными сценами на всех 78 картах.',
      uk: 'Класична ілюстрована система Артура Вейта та Памели Колман-Сміт (1909–1910) із сюжетними сценами на всіх 78 картах.',
      en: 'Classical 1909–1910 Waite & Colman Smith tradition with scenic imagery across all 78 cards.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Самостоятельная классическая система, опирающаяся на тексты Уэйта 1910 г. Если карта не заполнена в RWS, авторский текст ARCANA не подставляется.',
      uk: 'Самостійна класична система на основі праці Вейта 1910 р. Якщо карта не заповнена в RWS, авторський текст ARCANA не підставляється.',
      en: 'Independent classical system grounded in Waite (1910). Missing RWS entries are never silently replaced with ARCANA editorial text.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Исторически связана с Golden Dawn, но не тождественна ей: Уэйт поставил Силу на VIII, Справедливость на XI и переработал символику Младших Арканов.',
      uk: 'Історично пов’язана з Golden Dawn, але не тотожна їй: Вейт поставив Силу на VIII, Справедливість на XI і переосмислив Молодші Аркани.',
      en: 'Connected to Golden Dawn yet distinct: Waite placed Strength at VIII and Justice at XI and redesigned scenic Minor Arcana.',
    }),
    availableDataKinds: ['interpretation', 'symbolism'],
    limitations: makeLocalizedV4({
      ru: 'В текущей версии базы заполнены ключевые эталонные карты RWS (прямые значения и символика колоды). Для остальных карт и перевёрнутых значений честно отображается отсутствие данных RWS.',
      uk: 'У поточній версії бази заповнені ключові еталонні карти RWS (прямі значення та символіка колоди). Для решти карт і перевернутих позицій чесно показується відсутність даних RWS.',
      en: 'Currently covers curated reference RWS cards (upright and deck-specific symbolism); remaining cards and RWS reversals honestly report missing data.',
    }),
    sourceRefs: ['src-waite-1910'],
  },
  {
    id: 'golden_dawn',
    role: 'additional',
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
      ru: 'Герметико-каббалистическая система ордена: Сефирот, пути Древа Жизни, буквы иврита и 36 астрологических деканов.',
      uk: 'Герметико-кабалістична система ордену: Сефірот, шляхи Дерева Життя, літери івриту та 36 астрологічних деканів.',
      en: 'Hermetic Kabbalistic order system linking Sephiroth, Tree of Life paths, Hebrew letters, and 36 zodiacal decans.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Справедливость стоит на VIII (Lamed), Сила — на XI (Teth). Перевёрнутые карты не используются; акцент на каббале и стихийных достоинствах.',
      uk: 'Справедливість на VIII (Lamed), Сила — на XI (Teth). Перевернуті карти не використовуються; фокус на кабалі та стихійних гідностях.',
      en: 'Justice VIII (Lamed) and Strength XI (Teth); omits card reversals in favor of elemental dignities and Kabbalistic attributions.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Император — Heh, Звезда — Tzaddi. Полные таблицы соответствий присутствуют для Старших Арканов (0–21) и числовых карт (1–10).',
      uk: 'Імператор — Heh, Зірка — Tzaddi. Повні таблиці відповідностей наявні для Старших Арканів (0–21) і числових карт (1–10).',
      en: 'Emperor (Heh) / Star (Tzaddi). Full attribution tables cover Major 0–21 and numbered Minor 1–10.',
    }),
    availableDataKinds: ['correspondences', 'interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Традиция не использует перевёрнутые карты. Самостоятельный текст трактовки пока есть для Шута; остальные 61 карта имеют только каббалистико-астрологические соответствия, а придворные карты не заполнены.',
      uk: 'Традиція не використовує перевернуті карти. Окремий текст тлумачення поки є для Блазня; ще 61 карта містить лише кабалістичні та астрологічні відповідності, а придворні не заповнені.',
      en: 'Does not support reversals. Full prose interpretation is currently authored for The Fool; 61 cards hold attributions only, and Court cards lack GD entries.',
    }),
    sourceRefs: ['src-golden-dawn-regardie'],
  },
  {
    id: 'marseille',
    role: 'additional',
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
      ru: 'Европейская гравюрная традиция с геометрическими несюжетными Младшими Арканами, опорой на число и направление взгляда.',
      uk: 'Європейська гравюрна традиція з геометричними несюжетними Молодшими Арканами, опорою на число та напрямок погляду.',
      en: 'Historical woodcut lineage with non-scenic pip cards read via number geometry, suit, and gaze direction.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Justice VIII / Force XI; Младшие Арканы не имеют бытовых сцен RWS, а в системе нет обязательного перевёртывания и деканов Golden Dawn.',
      uk: 'Justice VIII / Force XI; Молодші Аркани без сюжетних сцен RWS, без обов’язкового перевертання й деканів Golden Dawn.',
      en: 'Justice VIII / Force XI; non-scenic pip cards without RWS scenes, reversals, or Golden Dawn decans.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'В центре внимания — визуальная структура гравюры, ритм чисел и диалог фигур внутри расклада.',
      uk: 'У центрі уваги — візуальна структура гравюри, ритм чисел і діалог фігур у розкладі.',
      en: 'Centers on woodcut visual symmetry, number patterns, and figure interaction.',
    }),
    availableDataKinds: ['interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Не поддерживает перевёрнутые трактовки из базы. Самостоятельные тексты сейчас есть для Шута (Le Mat) и Мага (Le Bateleur); остальные 76 карт не заполнены.',
      uk: 'Не підтримує перевернуті значення з бази. Окремі тексти наразі є для Блазня (Le Mat) та Мага (Le Bateleur); решта 76 карт не заповнені.',
      en: 'Omits card reversals. Curated prose currently covers Le Mat and Le Bateleur only; 76 cards are marked missing.',
    }),
    sourceRefs: ['src-marseille-converse'],
  },
  {
    id: 'thoth',
    role: 'additional',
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
      ru: 'Телемитско-герметическая система Алистера Кроули и Фриды Харрис с собственными названиями карт и перестановкой Tzaddi / Heh.',
      uk: 'Телемітсько-герметична система Алістера Кроулі та Фріди Гарріс із власними назвами карт і перестановкою Tzaddi / Heh.',
      en: 'Aleister Crowley and Frieda Harris system featuring distinct titles and the Tzaddi/Heh attribution swap.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Меняет соответствия Императора (Tzaddi) и Звезды (Heh), использует названия Adjustment (VIII), Lust (XI), The Magus и не применяет перевёрнутые карты.',
      uk: 'Змінює відповідності Імператора (Tzaddi) та Зірки (Heh), вживає назви Adjustment (VIII), Lust (XI), The Magus і не застосовує перевернуті карти.',
      en: 'Swaps Tzaddi (Emperor) and Heh (Star), uses titles like Adjustment/Lust/The Magus, and omits reversals.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Опирается на динамику воли, телемитский символизм и астрологические подписи Фриды Харрис.',
      uk: 'Спирається на динаміку волі, телемітський символізм і астрологічні знаки Фріди Гарріс.',
      en: 'Built on will dynamics, Thelemic iconography, and Harris’s astrological sigils.',
    }),
    availableDataKinds: ['interpretation', 'correspondences'],
    limitations: makeLocalizedV4({
      ru: 'Перевёрнутые карты не поддерживаются. Полные трактовки сейчас есть для Шута и Мага, а для Императора и Звезды — соответствия Tzaddi/Heh; остальные 74 карты не заполнены.',
      uk: 'Перевернуті карти не підтримуються. Повні тлумачення є для Блазня та Мага, а для Імператора й Зірки — відповідності Tzaddi/Heh; решта 74 карти не заповнені.',
      en: 'No reversals. Curated readings exist for Fool & Magus, plus Tzaddi/Heh correspondences for Emperor & Star; remaining 74 cards report missing data.',
    }),
    sourceRefs: ['src-crowley-thoth-1944'],
  },
  {
    id: 'etteilla',
    role: 'additional',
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
      ru: 'Первая систематизированная гадательная школа Таро XVIII века (Жан-Батист Алльетт) с прямой и перевёрнутой семантикой.',
      uk: 'Перша систематизована ворожильна школа Таро XVIII століття (Жан-Батист Альєтт) із прямою та перевернутою семантикою.',
      en: '18th-century divinatory method created by Jean-Baptiste Alliette using distinct upright & reversed lexicons.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Самостоятельная до-оккультная французская ветвь XVIII века с иной нумерацией Старших Арканов и практически-событийной гадательной лексикой.',
      uk: 'Самостійна до-окультна французька гілка XVIII століття з іншою нумерацією Старших Арканів і практичною ворожильною лексикою.',
      en: 'Independent 18th-century divinatory branch predating 19th-century occult synthesis, with its own card ordering.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Не смешивается с более поздней школой Леви и Папюса.',
      uk: 'Не поєднується з пізнішою школою Леві та Папюса.',
      en: 'Kept historically separate from 19th-century French occultists.',
    }),
    availableDataKinds: ['interpretation'],
    limitations: makeLocalizedV4({
      ru: 'В текущей базе присутствует только эталонная запись для Шута (прямое положение); остальные 77 карт и перевёрнутые значения Эттейлы пока отсутствуют.',
      uk: 'У поточній базі є лише еталонний запис для Блазня (пряме положення); решта 77 карт і перевернуті значення Еттейли поки відсутні.',
      en: 'Currently contains only the upright Fool reference entry; 77 cards and Etteilla reversals are missing.',
    }),
    sourceRefs: ['src-etteilla-1783'],
  },
  {
    id: 'french_occult',
    role: 'additional',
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
      ru: 'Континентальная оккультная традиция XIX века (Элифас Леви, Папюс), связавшая Старшие Арканы с буквами иврита независимо от Golden Dawn.',
      uk: 'Континентальна окультна традиція XIX століття (Еліфас Леві, Папюс), що поєднала Старші Аркани з літерами івриту незалежно від Golden Dawn.',
      en: '19th-century continental lineage (Éliphas Lévi, Papus) linking Major Arcana with Hebrew letters independently of Golden Dawn.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Отличается от RWS и Golden Dawn: например, в схеме Папюса ненумерованный Шут часто ставится между 20 и 21 с буквой Шин вместо Алеф.',
      uk: 'Відрізняється від RWS та Golden Dawn: наприклад, у схемі Папюса ненумерований Блазень часто ставиться між 20 і 21 з літерою Шин замість Алеф.',
      en: 'Differs from RWS and Golden Dawn: e.g., Papus places the unnumbered Fool between XX and XXI with Hebrew letter Shin.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Внутри самой школы существовали разные авторские схемы (Леви, Папюс, Вирт), поэтому традиция не является единым догматическим стандартом.',
      uk: 'Усередині самої школи існували різні авторські схеми (Леві, Папюс, Вірт), тому традиція не є єдиним стандартом.',
      en: 'Encompasses distinct author schemes (Lévi vs. Papus) rather than a single monolithic manual.',
    }),
    availableDataKinds: ['interpretation', 'correspondences'],
    limitations: makeLocalizedV4({
      ru: 'Не использует перевёрнутые карты в данной модели и опирается на несколько неоднородных первоисточников (Леви, Папюс). Сейчас заполнена только карта Шута.',
      uk: 'Не використовує перевернуті карти у цій моделі та спирається на кілька неоднорідних першоджерел (Леві, Папюс). Зараз заповнена лише карта Блазня.',
      en: 'Omits reversals and spans varied historical sources (Lévi, Papus). Currently only The Fool has standalone data.',
    }),
    sourceRefs: ['src-french-occult-levi-papus'],
  },
  {
    id: 'jungian_lens',
    role: 'additional',
    name: makeLocalizedV4({
      ru: 'Юнгианская оптика (рефлексивная модель)',
      uk: 'Юнгіанська оптика (рефлексивна модель)',
      en: 'Jungian Lens (Reflective Model)',
    }),
    category: 'psychological_lens',
    historicalPeriod: 'XX–XXI вв.',
    supportsReversed: true,
    isPsychologicalLens: true,
    description: makeLocalizedV4({
      ru: 'Современная рефлексивная психологическая оптика: чтение символов через архетипы, Персону, Тень и процесс индивидуации.',
      uk: 'Сучасна рефлексивна психологічна оптика: читання символів через архетипи, Персону, Тінь та процес індивідуації.',
      en: 'Modern reflective psychological lens exploring archetypes, Shadow patterns, and individuation.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Это не историческая гадательная школа, а метафорический инструмент саморефлексии. Не даёт событийных прогнозов и не является клиническим тестом.',
      uk: 'Це не історична ворожильна школа, а метафоричний інструмент саморефлексії. Не дає подієвих прогнозів і не є клінічним тестом.',
      en: 'Not a historical divination tradition or clinical diagnostic test; functions strictly as a symbolic mirror for reflection.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Для 22 Старших Арканов сопоставляет юнгианский архетип (прямой фокус) и теневой аспект (искажение / перевёрнутая позиция).',
      uk: 'Для 22 Старших Арканів зіставляє юнгіанський архетип (прямий фокус) і тіньовий аспект (перевернута позиція).',
      en: 'Maps archetypal poles and shadow dynamics across the 22 Major Arcana.',
    }),
    availableDataKinds: ['psychology', 'interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Не является исторической традицией Таро. Самостоятельный архетипический и теневой разбор заполнен для 22 Старших Арканов (частичный формат); 56 Младших Арканов не имеют отдельной юнгианской трактовки.',
      uk: 'Не є історичною традицією Таро. Окремий архетипний і тіньовий розбір заповнений для 22 Старших Арканів (частковий формат); 56 Молодших Арканів не мають окремого юнгіанського тлумачення.',
      en: 'Not a historical tarot school. Provides partial archetypal/shadow readings for 22 Major Arcana only; Minor Arcana lack standalone Jungian interpretations.',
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
