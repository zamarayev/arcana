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
      ru: 'В пакете v4.1 заполнены все 78 прямых и 78 перевёрнутых значений по «The Pictorial Key to the Tarot» (А. Э. Уэйт, 1910) без слияния с редакционными текстами ARCANA.',
      uk: 'У пакеті v4.1 заповнені всі 78 прямих і 78 перевернутих значень за «The Pictorial Key to the Tarot» (А. Е. Вейт, 1910) без змішування з редакційними текстами ARCANA.',
      en: 'Knowledge Expansion v4.1 covers all 78 upright and 78 reversed Waite (1910) meanings without merging ARCANA editorial prose.',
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
      ru: 'Герметико-каббалистическая система ордена: Сефирот, пути Древа Жизни, буквы иврита, 36 деканов и ранги двора по рукописи Book T.',
      uk: 'Герметико-кабалістична система ордену: Сефірот, шляхи Дерева Життя, літери івриту, 36 деканів та ранги двору за рукописом Book T.',
      en: 'Hermetic Kabbalistic order system linking Sephiroth, Tree of Life paths, Hebrew letters, 36 decans, and Book T Court ranks.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Справедливость стоит на VIII (Lamed), Сила — на XI (Teth). Перевёрнутые карты не используются; придворные ранги читаются как Knight (Огонь), Queen (Вода), Prince (Воздух), Princess (Земля).',
      uk: 'Справедливість на VIII (Lamed), Сила — на XI (Teth). Перевернуті карти не використовуються; придворні ранги читаються як Knight, Queen, Prince, Princess.',
      en: 'Justice VIII (Lamed) and Strength XI (Teth); omits reversals and pairs Book T Court ranks (Knight/Queen/Prince/Princess) with sub-elements.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Император — Heh, Звезда — Tzaddi. Охватывает 22 Старших Аркана, 4 Туза, 36 деканов (2–10) и 16 придворных карт Book T.',
      uk: 'Імператор — Heh, Зірка — Tzaddi. Охоплює 22 Старших Аркани, 4 Тузи, 36 деканів (2–10) і 16 придворних карт Book T.',
      en: 'Emperor (Heh) / Star (Tzaddi). Covers 22 Majors, 4 Aces, 36 decans (2–10), and 16 Book T Court cards.',
    }),
    availableDataKinds: ['correspondences', 'interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Традиция не использует перевёрнутые карты. В v4.1 заполнены все 78 прямых карт по Book T (1912) и Регарди (1940) вместе со стихийными и астрологическими соответствиями.',
      uk: 'Традиція не використовує перевернуті карти. У v4.1 заповнені всі 78 прямих карт за Book T (1912) та Регарді (1940) разом із відповідностями.',
      en: 'Does not support reversals. Expansion v4.1 covers all 78 upright cards via Book T (1912) and Regardie (1940) alongside full correspondences.',
    }),
    sourceRefs: ['src-book-t-1912', 'src-regardie-gd-1940', 'src-golden-dawn-regardie'],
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
      ru: 'Justice VIII / Force XI; Младшие Арканы не имеют бытовых сцен RWS, а ранняя игровая история колоды (XVII в.) строго отделена от поздних гадательных слоёв (XVIII–XIX вв.).',
      uk: 'Justice VIII / Force XI; Молодші Аркани без сюжетних сцен RWS, а рання ігрова історія колоди (XVII ст.) відокремлена від пізніх ворожильних шарів.',
      en: 'Justice VIII / Force XI; non-scenic pip cards without RWS scenes, keeping early 17th-c. game history distinct from later 18th-c. divinatory annotations.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'В центре внимания — визуальная структура гравюры, ритм чисел и диалог фигур внутри расклада.',
      uk: 'У центрі уваги — візуальна структура гравюри, ритм чисел і діалог фігур у розкладі.',
      en: 'Centers on woodcut visual symmetry, number patterns, and figure interaction.',
    }),
    availableDataKinds: ['interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Не поддерживает перевёрнутые трактовки из базы. В v4.1 заполнены все 22 Старших Аркана (с разграничением ранней игровой иконографии Vachier 1639 и гадательных заметок Tourcaty 1734–1753); 56 несюжетных Младших Арканов честно отмечены как незаполненные.',
      uk: 'Не підтримує перевернуті значення з бази. У v4.1 заповнені всі 22 Старших Аркани; 56 несюжетних Молодших Арканів чесно лишаються незаповненими.',
      en: 'Omits reversals. Expansion v4.1 covers all 22 Major Arcana separating early game iconography from later 1734–1753 divinatory notes; 56 non-scenic Minor cards remain honestly uncovered.',
    }),
    sourceRefs: ['src-marseille-bnf-1639', 'src-marseille-bnf-1734', 'src-dummett-1981', 'src-marseille-converse'],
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
      ru: 'Телемитско-герметическая система Алистера Кроули и Фриды Харрис с собственными названиями карт, мастью Дисков и перестановкой Tzaddi / Heh.',
      uk: 'Телемітсько-герметична система Алістера Кроулі та Фріди Гарріс із власними назвами карт, мастю Дисків та перестановкою Tzaddi / Heh.',
      en: 'Aleister Crowley and Frieda Harris system featuring distinct titles, Suit of Disks, and the Tzaddi/Heh attribution swap.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Меняет соответствия Императора (Tzaddi) и Звезды (Heh), использует названия Adjustment (VIII), Lust (XI), Art (XIV), The Aeon (XX), The Universe (XXI), ранги Knight/Queen/Prince/Princess и не применяет перевёрнутые карты.',
      uk: 'Змінює відповідності Імператора (Tzaddi) та Зірки (Heh), вживає назви Adjustment (VIII), Lust (XI), Art (XIV), The Aeon (XX), The Universe (XXI), ранги Knight/Queen/Prince/Princess і не застосовує перевернуті карти.',
      en: 'Swaps Tzaddi (Emperor) and Heh (Star), uses titles like Adjustment/Lust/Art/Aeon/Universe, Knight/Queen/Prince/Princess Court ranks, Suit of Disks, and omits reversals.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Опирается на динамику воли, телемитский символизм и астрологические подписи Фриды Харрис.',
      uk: 'Спирається на динаміку волі, телемітський символізм і астрологічні знаки Фріди Гарріс.',
      en: 'Built on will dynamics, Thelemic iconography, and Harris’s astrological sigils.',
    }),
    availableDataKinds: ['interpretation', 'correspondences'],
    limitations: makeLocalizedV4({
      ru: 'Перевёрнутые карты не поддерживаются. В v4.1 заполнены все 78 прямых карт в самостоятельных кратких пересказах по «Книге Тота» (1944) без воспроизведения защищённых иллюстраций.',
      uk: 'Перевернуті карти не підтримуються. У v4.1 заповнені всі 78 прямих карт у самостійних стислих переказах за «Книгою Тота» (1944).',
      en: 'No reversals. Expansion v4.1 covers all 78 upright cards via original concise paraphrases of The Book of Thoth (1944) without reproducing artwork.',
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
      ru: 'Первая систематизированная гадательная школа Таро XVIII века (Жан-Батист Алльетт) с прямой и перевёрнутой семантикой и собственной нумерацией колоды.',
      uk: 'Перша систематизована ворожильна школа Таро XVIII століття (Жан-Батист Альєтт) із прямою та перевернутою семантикою й власною нумерацією.',
      en: '18th-century divinatory method created by Jean-Baptiste Alliette using distinct upright/reversed lexicons and its own deck ordering.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Самостоятельная до-оккультная французская ветвь XVIII века с иной нумерацией Старших Арканов (например, Солнце #2, Луна #3, Звёзды #4, Справедливость #9, Сила #11, Благоразумие #12, Смерть #17) и практически-событийной гадательной лексикой.',
      uk: 'Самостійна до-окультна французька гілка XVIII століття з іншою нумерацією Старших Арканів і практичною ворожильною лексикою.',
      en: 'Independent 18th-century divinatory branch predating 19th-century occult synthesis, mapped cautiously via explicit Etteilla #1–#78 indices.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Не смешивается с более поздней школой Леви и Папюса; спорные карты без прямого соответствия не домысливаются.',
      uk: 'Не поєднується з пізнішою школою Леві та Папюса; спірні карти без прямої відповідності не домислюються.',
      en: 'Kept historically separate from 19th-century French occultists; non-equivalent Creation/Minor cards remain honestly unmapped.',
    }),
    availableDataKinds: ['interpretation'],
    limitations: makeLocalizedV4({
      ru: 'В v4.1 добавлены 16 подтверждённых Старших Арканов (прямые и перевёрнутые значения в статусе review с явной привязкой к номерам колоды Эттейлы 1783 г.). Карты творения без прямого аналога и 56 Младших Арканов честно оставлены незаполненными.',
      uk: 'У v4.1 додані 16 підтверджених Старших Арканів (прямі й перевернуті значення у статусі review із прив’язкою до номерів Еттейли 1783 р.). Неоднозначні карти та 56 Молодших чесно лишаються незаповненими.',
      en: 'Expansion v4.1 covers 16 confirmed Major correspondences upright & reversed (editorialStatus: review) with explicit 1783 Etteilla numbering; non-equivalent Creation trumps and 56 Minors remain honestly missing.',
    }),
    sourceRefs: ['src-etteilla-1783', 'src-pooley-2023'],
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
      ru: 'Континентальная оккультная традиция XIX века (Элифас Леви, Папюс), связавшая Старшие Арканы с буквами иврита (I=Алеф … 0=Шин, XXI=Тау) независимо от Golden Dawn.',
      uk: 'Континентальна окультна традиція XIX століття (Еліфас Леві, Папюс), що поєднала Старші Аркани з літерами івриту незалежно від Golden Dawn.',
      en: '19th-century continental lineage (Éliphas Lévi, Papus) linking Major Arcana with Hebrew letters (I=Aleph … 0=Shin, XXI=Tau) independently of Golden Dawn.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Отличается от RWS и Golden Dawn: Маг связан с Алеф, VIII Справедливость с Хет, XI Сила с Каф, а ненумерованный Шут с буквой Шин между XX и XXI.',
      uk: 'Відрізняється від RWS і Golden Dawn: Маг пов’язаний з Алеф, VIII Справедливість із Хет, XI Сила з Каф, а ненумерований Блазень із літерою Шин між XX та XXI.',
      en: 'Differs from RWS and Golden Dawn: I Magician=Aleph, VIII Justice=Cheth, XI Strength=Kaph, and Fool=Shin between XX and XXI.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'В каждой карте явно разграничены философско-ритуальный взгляд Элифаса Леви (1854) и системные таблицы Папюса (1892).',
      uk: 'У кожній карті явно розмежовані погляди Еліфаса Леві (1854) та системні таблиці Папюса (1892).',
      en: 'Explicitly preserves differences between Éliphas Lévi (1854) and Papus (1892) within every Major Arcana entry.',
    }),
    availableDataKinds: ['interpretation', 'correspondences'],
    limitations: makeLocalizedV4({
      ru: 'Не использует перевёрнутые карты в данной модели. В v4.1 заполнены все 22 Старших Аркана с раздельным цитированием Леви (1854) и Папюса (1892); 56 Младших Арканов честно оставлены незаполненными.',
      uk: 'Не використовує перевернуті карти у цій моделі. У v4.1 заповнені всі 22 Старших Аркани з роздільним цитуванням Леві (1854) і Папюса (1892); 56 Молодших Арканів чесно лишаються незаповненими.',
      en: 'Omits reversals. Expansion v4.1 covers all 22 Major Arcana distinguishing Lévi (1854) vs. Papus (1892); 56 Minor cards remain honestly uncovered.',
    }),
    sourceRefs: ['src-levi-1854', 'src-papus-1892', 'src-french-occult-levi-papus'],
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
      ru: 'Современная рефлексивная психологическая оптика: чтение символов через архетипы, Персону, Тень и психологические функции.',
      uk: 'Сучасна рефлексивна психологічна оптика: читання символів через архетипи, Персону, Тінь і психологічні функції.',
      en: 'Modern reflective psychological lens exploring archetypes, Shadow patterns, Persona, and psychic functions.',
    }),
    differenceFromBase: makeLocalizedV4({
      ru: 'Это не историческая гадательная школа и не авторская система Таро К. Г. Юнга, а метафорический инструмент саморефлексии. Не даёт событийных прогнозов и не является клиническим тестом.',
      uk: 'Це не історична ворожильна школа й не авторська система Таро К. Г. Юнга, а метафоричний інструмент саморефлексії. Не дає подієвих прогнозів і не є клінічним тестом.',
      en: 'Not a historical divination tradition, not authored by C. G. Jung, and not a clinical test; functions strictly as a symbolic mirror.',
    }),
    distinguishingNotes: makeLocalizedV4({
      ru: 'Для 22 Старших Арканов исследует архетип и Тень; для 56 Младших — рефлексию психических функций (интуиция, чувство, Логос, ощущение) в прямом и теневом полюсах.',
      uk: 'Для 22 Старших Арканів досліджує архетип і Тінь; для 56 Молодших — рефлексію психічних функцій у прямому й тіньовому полюсах.',
      en: 'Maps archetypal dynamics across 22 Majors and reflective psychic functions across 56 Minors in upright and shadow poles.',
    }),
    availableDataKinds: ['psychology', 'interpretation'],
    limitations: makeLocalizedV4({
      ru: 'Не является исторической традицией Таро и не приписывает трактовки карт самому К. Г. Юнгу. В v4.1 дополнены все 56 Младших Арканов (обе ориентации) как современная редакционная рефлексивная модель (статус «частичный»).',
      uk: 'Не є історичною традицією Таро й не приписує тлумачення карт самому К. Г. Юнгу. У v4.1 доповнені всі 56 Молодших Арканів (обидві орієнтації) як сучасна рефлексивна модель (статус «частковий»).',
      en: 'Not a historical tarot school and never attributed directly to Jung as a tarot manual. Expansion v4.1 adds all 56 Minor Arcana (both orientations) strictly as a modern reflective partial lens.',
    }),
    sourceRefs: ['src-jung-1959', 'src-neher-1996', 'src-jung-archetypes', 'src-arcana-expansion-v1'],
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
