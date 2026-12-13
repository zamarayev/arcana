import type {
  CardIdV4,
  CourtRankProfile,
  CourtRankV4,
  Interpretation,
  TarotCardV4,
  TraditionId,
} from '../../domain/types/knowledge';
import { loadRawTarotLibrary } from '../tarotLibrary';
import { createAsyncCache } from './asyncCache';
import { loadCardsV4Array } from './cardsV4';
import { loadCourtRanksByName } from './correspondencesAndPsychology';
import {
  loadExpansionModule,
  type ExpansionMajorEsotericEntry,
  type ExpansionNumerologyEntry,
} from './expansionModule';
import { makeLocalizedV4 } from './localization';
import { buildSupplementInterpretations } from './supplementV41';
import { TRADITIONS_BY_ID } from './traditionsAndDecks';
import { mergeV42ThematicInterpretations } from './v42Loaders';

interface RawLibraryCardFull {
  id: string;
  symbolism: { ru: string; uk: string };
  upright: {
    general: { ru: string; uk: string };
    love: { ru: string; uk: string };
    career: { ru: string; uk: string };
    finance: { ru: string; uk: string };
    advice: { ru: string; uk: string };
  };
  reversed: {
    general: { ru: string; uk: string };
    love: { ru: string; uk: string };
    career: { ru: string; uk: string };
    finance: { ru: string; uk: string };
    warning: { ru: string; uk: string };
  };
}

interface CuratedOverrideEntry {
  meaning: { ru: string; uk: string; en: string };
  advice: { ru: string; uk: string; en: string };
  light: { ru: string; uk: string; en: string };
  shadow: { ru: string; uk: string; en: string };
}

const CURATED_TRADITION_OVERRIDES: Partial<Record<string, CuratedOverrideEntry>> = {
  'major_00_fool::rws': {
    meaning: {
      ru: 'В ключе Уэйта (1910) юноша на краю скалы с белой розой воплощает дух в поисках живого опыта — шаг в неизвестность с чистым сердцем.',
      uk: 'У ключі Вейта (1910) юнак на краю скелі з білою трояндою уособлює дух у пошуках живого досвіду — крок у невідомість із чистим серцем.',
      en: 'In Waite’s Pictorial Key (1910), The Fool at the cliff edge with a white rose is spirit entering experience unburdened by fear.',
    },
    advice: {
      ru: 'Сделайте искренний первый шаг без тяжёлых предубеждений, но смотрите под ноги.',
      uk: 'Зробіть щирий перший крок без важких упереджень, але дивіться під ноги.',
      en: 'Step into the new with clarity and sincerity while staying attentive to your footing.',
    },
    light: {
      ru: 'Чистый порыв, искренность, открытость миру, отсутствие цинизма.',
      uk: 'Чистий порив, щирість, відкритість світу, відсутність цинізму.',
      en: 'Pure curiosity, sincerity, openness, freedom from cynicism.',
    },
    shadow: {
      ru: 'Безрассудство, опьянение иллюзией или беспечность на самом краю.',
      uk: 'Безрозсудність, сп’яніння ілюзією або легковажність на межі.',
      en: 'Folly, intoxication, or blind recklessness at the precipice.',
    },
  },
  'minor_swords_03_three::rws': {
    meaning: {
      ru: 'Классический образ Памелы Колман-Смит: три меча, пронзающие сердце под дождём, говорят о болезненной, но трезвой ясности правды и освобождении от иллюзий.',
      uk: 'Класичний образ Памели Колман-Сміт: три мечі, що пронизують серце під дощем, означають болісну, але тверезу ясність правди.',
      en: 'Colman Smith’s iconic scene of three swords piercing a heart under rain marks painful yet sobering truth and emotional release.',
    },
    advice: {
      ru: 'Признайте правду такой, какая она есть, — честное переживание быстрее приводит к исцелению, чем самообман.',
      uk: 'Визнайте правду такою, як вона є, — чесне проживання швидше веде до зцілення, ніж самообман.',
      en: 'Face the honest truth directly; clear grief heals faster than denial.',
    },
    light: {
      ru: 'Честное прояснение, конец мучительных сомнений, очищение чувств.',
      uk: 'Чесне прояснення, кінець болісних сумнівів, очищення почуттів.',
      en: 'Honest clarity, end of lingering illusions, emotional catharsis.',
    },
    shadow: {
      ru: 'Застревание в обиде, сердечная боль, резкое отчуждение.',
      uk: 'Застрягання в образі, серцевий біль, різке відчуження.',
      en: 'Lingering sorrow, heartbreak, sharp separation.',
    },
  },
  'minor_cups_13_queen::rws': {
    meaning: {
      ru: 'Уэйт описывает Королеву Кубков как чистое зеркало воображения, глубины чувств и тихого сочувствия, которому необходима устойчивая опора на реальность.',
      uk: 'Вейт описує Королеву Кубків як чисте дзеркало уяви, глибини почуттів та тихого співчуття, що потребує опори на реальність.',
      en: 'Waite portrays the Queen of Cups as a clear mirror of imagination, deep empathy, and vision anchored by quiet inner poise.',
    },
    advice: {
      ru: 'Доверяйте внутреннему чутью и берегите душевные границы, не растворяясь в чужих переживаниях.',
      uk: 'Довіряйте внутрішньому чуттю й бережіть душевні межі, не розчиняючись у чужих переживаннях.',
      en: 'Honor intuition and compassion while keeping healthy emotional boundaries.',
    },
    light: {
      ru: 'Мудрая эмпатия, тонкое воображение, верность сердцу.',
      uk: 'Мудра емпатія, тонка уява, вірність серцю.',
      en: 'Wise empathy, perceptive imagination, quiet integrity.',
    },
    shadow: {
      ru: 'Уход в грёзы, эмоциональная закрытость или зависимость от настроений.',
      uk: 'Утеча в мрії, емоційна закритість або залежність від настроїв.',
      en: 'Daydream escapism, moodiness, or emotional overwhelm.',
    },
  },
  'major_00_fool::golden_dawn': {
    meaning: {
      ru: 'В системе Golden Dawn 0-й Аркан (буква Алеф, 11-й путь Кетер — Хокма) выражает чистое дыхание духа и первичную стихию Воздуха до проявления плотной формы.',
      uk: 'У системі Golden Dawn 0-й Аркан (літера Алеф, 11-й шлях Кетер — Хокма) виражає чистий подих духу й первинну стихію Повітря.',
      en: 'In Golden Dawn attribution, Key 0 (Aleph, 11th Path Kether–Chokmah) represents pure Spirit-Air breath preceding material form.',
    },
    advice: {
      ru: 'Опирайтесь на ясность первого духовного импульса, не сужая его преждевременными расчётами.',
      uk: 'Спирайтеся на ясність першого духовного імпульсу, не звужуючи його передчасними розрахунками.',
      en: 'Hold space for pure creative breath before forcing rigid structure.',
    },
    light: {
      ru: 'Первичный духовный импульс, тонкая проницательность Воздуха.',
      uk: 'Первинний духовний імпульс, тонка проникливість Повітря.',
      en: 'Primordial spiritual impulse and lucid Air.',
    },
    shadow: {
      ru: 'Рассеивание силы из-за отсутствия заземления на Древе Жизни.',
      uk: 'Розсіювання сили через брак заземлення на Дереві Життя.',
      en: 'Dispersal of force when ungrounded below the Supernals.',
    },
  },
  'major_00_fool::thoth': {
    meaning: {
      ru: 'В «Книге Тота» Кроули трактует Шута (Aleph, Воздух) как творческую пустоту и внезапную весеннюю энергию, из которой рождается парадокс творения.',
      uk: 'У «Книзі Тота» Кроулі тлумачить Блазня (Aleph, Повітря) як творчу порожнечу й весняний порив, із якого народжується творіння.',
      en: 'Crowley’s Book of Thoth reads The Fool (Aleph) as creative emptiness and sudden vernal impulse before form crystallizes.',
    },
    advice: {
      ru: 'Позвольте новому замыслу возникнуть естественно, не пытаясь загнать его в старые рамки.',
      uk: 'Дозвольте новому задуму виникнути природно, не заганяючи його в старі рамки.',
      en: 'Allow the fresh creative flash to emerge without forcing old structures.',
    },
    light: {
      ru: 'Спонтанный гений, открытый потенциал, лёгкость обновления.',
      uk: 'Спонтанний геній, відкритий потенціал, легкість оновлення.',
      en: 'Spontaneous genius, open potential, renewal.',
    },
    shadow: {
      ru: 'Уход в чистую абстракцию без воли к воплощению.',
      uk: 'Ухід у чисту абстракцію без волі до втілення.',
      en: 'Pure abstraction detached from grounded will.',
    },
  },
  'major_01_magician::thoth': {
    meaning: {
      ru: 'В Таро Тота это Маг (The Magus, Beth, Меркурий): быстрый передатчик воли через слово, знак и гибкую трансформацию мысли в действие.',
      uk: 'У Таро Тота це The Magus (Beth, Меркурій): швидкий провідник волі через слово, знак і гнучку трансформацію думки в дію.',
      en: 'In Thoth, The Magus (Beth, Mercury) is swift transmission of will through speech, symbol, and agile intellect.',
    },
    advice: {
      ru: 'Оттачивайте точность слова и намерения — сейчас мысль быстро обретает форму.',
      uk: 'Відточуйте точність слова та наміру — зараз думка швидко набуває форми.',
      en: 'Sharpen speech and intent; nimble focus turns thought into action.',
    },
    light: {
      ru: 'Ясность ума, ловкость, точная передача замысла.',
      uk: 'Ясність розуму, спритність, точна передача задуму.',
      en: 'Mental agility, dexterity, clear transmission of intent.',
    },
    shadow: {
      ru: 'Ловкость ради иллюзии, пустая игра словами и софистика.',
      uk: 'Спритність заради ілюзії, порожня гра словами та софістика.',
      en: 'Trickery, empty sophistry, scattered intellect.',
    },
  },
  'major_00_fool::marseille': {
    meaning: {
      ru: 'В Марсельском Таро Le Mat не имеет номера: он свободно проходит сквозь весь порядок Арканов как образ пути, движения и выхода из тесных рамок.',
      uk: 'У Марсельському Таро Le Mat не має номера: він вільно проходить крізь увесь порядок Арканів як образ шляху, руху й виходу за тісні межі.',
      en: 'In Tarot de Marseille, unnumbered Le Mat moves freely across the trumps as pure motion, passage, and liberation from fixed bounds.',
    },
    advice: {
      ru: 'Двигайтесь вперёд налегке и наблюдайте, куда именно устремлён ваш взгляд и шаг.',
      uk: 'Рухайтеся вперед без зайвого тягаря й спостерігайте, куди саме спрямований ваш погляд і крок.',
      en: 'Travel light and notice where your step and gaze naturally lead.',
    },
    light: {
      ru: 'Свобода маршрута, живое движение, несвязанность старым сценарием.',
      uk: 'Свобода маршруту, живий рух, незалежність від старого сценарію.',
      en: 'Freedom of movement, unburdened passage, fresh horizon.',
    },
    shadow: {
      ru: 'Бродяжничество без цели, побег от обязательств.',
      uk: 'Блукання без мети, втеча від зобов’язань.',
      en: 'Aimless wandering or fleeing clear commitments.',
    },
  },
  'major_01_magician::marseille': {
    meaning: {
      ru: 'В Марсельском Таро Le Bateleur — молодой ремесленник с разложенными на столе предметами: у него уже есть первые средства, но мастерство рождается в практике руками.',
      uk: 'У Марсельському Таро Le Bateleur — молодий майстер із розкладеними на столі предметами: перші засоби вже є, та майстерність народжується в дії руками.',
      en: 'In Marseille, Le Bateleur is the artisan before an open table of tools: everything is ready to begin, and skill grows through concrete practice.',
    },
    advice: {
      ru: 'Не ждите совершенства — берите простой инструмент в руки и пробуйте на деле.',
      uk: 'Не чекайте досконалості — беріть простий інструмент у руки й пробуйте на ділі.',
      en: 'Begin directly with what lies on your table; mastery follows practice.',
    },
    light: {
      ru: 'Начало ремесла, живой интерес, открытые возможности.',
      uk: 'Початок ремесла, живий інтерес, відкриті можливості.',
      en: 'Fresh craft, practical initiative, readiness to start.',
    },
    shadow: {
      ru: 'Фокусничество на показ, неуверенность начинающего.',
      uk: 'Фокусництво напоказ, невпевненість початківця.',
      en: 'Showmanship without substance, beginner hesitation.',
    },
  },
  'major_00_fool::french_occult': {
    meaning: {
      ru: 'У Папюса и авторов французской оккультной школы ненумерованный Шут часто сопоставлен с буквой Шин между XX и XXI Арканами — как инстинктивный импульс, завершающий или обнуляющий цикл.',
      uk: 'У Папюса й авторів французької окультної школи ненумерований Блазень часто зіставлений із літерою Шин між XX та XXI Арканами — як імпульс завершення чи обнулення циклу.',
      en: 'In French occultism (notably Papus), the unnumbered Fool is often linked to Shin between XX and XXI as the instinctual pivot completing or resetting the cycle.',
    },
    advice: {
      ru: 'Учитывайте, что разные французские авторы (Леви и Папюс) расходятся в деталях схем; ищите смысл перехода между этапами.',
      uk: 'Враховуйте, що різні французькі автори (Леві та Папюс) розходяться в деталях схем; шукайте сенс переходу між етапами.',
      en: 'Note that Lévi and Papus differ on placements; focus on the threshold transition between cycles.',
    },
    light: {
      ru: 'Интуитивный поворот цикла, освобождение от инерции.',
      uk: 'Інтуїтивний поворот циклу, звільнення від інерції.',
      en: 'Intuitive turn of the cycle, release from inertia.',
    },
    shadow: {
      ru: 'Слепой порыв, игнорирующий уроки пройденного пути.',
      uk: 'Сліпий порив, що ігнорує уроки пройденого шляху.',
      en: 'Blind impulse ignoring hard-won lessons.',
    },
  },
  'major_00_fool::etteilla': {
    meaning: {
      ru: 'В гадательной системе Эттейлы XVIII века эта карта прямолинейно обозначает неразумный шаг, рассеянность, причуду или внезапный необдуманный порыв в бытовых делах.',
      uk: 'У ворожильній системі Еттейли XVIII століття ця карта прямолінійно позначає нерозважливий крок, розсіяність, примху або раптовий порив у побутових справах.',
      en: 'In Etteilla’s 18th-century divinatory lexicon, this card starkly signals folly, distraction, caprice, or an uncalculated sudden impulse in practical affairs.',
    },
    advice: {
      ru: 'Проверьте трезвый расчёт прежде, чем поддаваться внезапному желанию или сплетням.',
      uk: 'Перевірте тверезий розрахунок перед тим, як піддаватися раптовому бажанню чи чуткам.',
      en: 'Double-check practical facts before acting on a sudden whim.',
    },
    light: {
      ru: 'Острое предупреждение о легкомыслии до совершения ошибки.',
      uk: 'Гостре попередження про легковажність до здійснення помилки.',
      en: 'Clear early warning against carelessness.',
    },
    shadow: {
      ru: 'Опрометчивость, экстравагантность, потеря порядка в делах.',
      uk: 'Нерозважливість, екстравагантність, втрата ладу у справах.',
      en: 'Imprudence, extravagance, disorder in worldly matters.',
    },
  },
};

function buildEditorialInterpretations(
  card: TarotCardV4,
  deps: {
    rawBySlug: Record<string, RawLibraryCardFull>;
    majorEsotericByJsonId: Record<string, ExpansionMajorEsotericEntry>;
    expansionNumerology: Record<string, ExpansionNumerologyEntry>;
    courtRanksByName: Record<CourtRankV4, CourtRankProfile>;
  }
): Interpretation[] {
  const raw = deps.rawBySlug[card.slug];
  const esoteric = card.arcanaType === 'major' ? deps.majorEsotericByJsonId[card.slug] : undefined;
  const numEntry =
    card.arcanaType === 'minor' && card.number <= 10
      ? deps.expansionNumerology[String(card.number)]
      : undefined;
  const courtRankName =
    card.arcanaType === 'minor' && card.number >= 11
      ? ((card.rank.charAt(0).toUpperCase() + card.rank.slice(1)) as 'Page' | 'Knight' | 'Queen' | 'King')
      : undefined;
  const courtEntry = courtRankName ? deps.courtRanksByName[courtRankName] : undefined;

  const extraRu = esoteric
    ? `Архетип: ${esoteric.jungianArchetype.ru}. Тайминг: ${esoteric.timing.ru}.`
    : numEntry
      ? `Нумерологический фокус (${card.number}): ${numEntry.archetype.ru}.`
      : courtEntry
        ? `Ранг двора: ${courtEntry.asAdvice.translations.ru?.text ?? ''}`
        : '';

  const extraUk = esoteric
    ? `Архетип: ${esoteric.jungianArchetype.uk}. Таймінг: ${esoteric.timing.uk}.`
    : numEntry
      ? `Нумерологічний фокус (${card.number}): ${numEntry.archetype.uk}.`
      : courtEntry
        ? `Ранг двора: ${courtEntry.asAdvice.translations.uk?.text ?? ''}`
        : '';

  const upright: Interpretation = {
    id: `interp-${card.id}-arcana_editorial-upright`,
    cardId: card.id,
    traditionId: 'arcana_editorial',
    orientation: 'upright',
    meaning: makeLocalizedV4(raw.upright.general),
    light: makeLocalizedV4({
      ru: `${card.keywordsUpright.ru.join(', ')}${extraRu ? ` — ${extraRu}` : ''}`,
      uk: `${card.keywordsUpright.uk.join(', ')}${extraUk ? ` — ${extraUk}` : ''}`,
    }),
    shadow: makeLocalizedV4(esoteric ? esoteric.shadowAspect : raw.reversed.general),
    motivation: makeLocalizedV4(raw.upright.general),
    fears: makeLocalizedV4(raw.reversed.warning),
    needs: makeLocalizedV4(raw.upright.advice),
    resources: makeLocalizedV4(raw.upright.advice),
    limitations: makeLocalizedV4(raw.reversed.warning),
    behavior: makeLocalizedV4(raw.upright.career),
    advice: makeLocalizedV4(raw.upright.advice),
    warning: makeLocalizedV4(raw.reversed.warning),
    reflectionQuestions: [
      makeLocalizedV4({
        ru: `Как лучше всего применить совет карты: ${raw.upright.advice.ru}`,
        uk: `Як найкраще застосувати пораду карти: ${raw.upright.advice.uk}`,
      }),
    ],
    possibleActions: [makeLocalizedV4(raw.upright.advice)],
    contexts: {
      general: makeLocalizedV4(raw.upright.general),
      love: makeLocalizedV4(raw.upright.love),
      career: makeLocalizedV4(raw.upright.career),
      finance: makeLocalizedV4(raw.upright.finance),
      advice: makeLocalizedV4(raw.upright.advice),
      family: makeLocalizedV4(raw.upright.love),
      friendship: makeLocalizedV4(raw.upright.love),
      self_discovery: makeLocalizedV4({
        ru: `${raw.upright.general.ru} ${extraRu}`.trim(),
        uk: `${raw.upright.general.uk} ${extraUk}`.trim(),
      }),
      creativity: makeLocalizedV4(raw.upright.career),
      wellbeing: makeLocalizedV4({
        ru: `Фокус бережной заботы о себе и ресурсе (не медицинский совет): ${raw.upright.advice.ru}`,
        uk: `Фокус дбайливої турботи про себе та ресурс (не медична порада): ${raw.upright.advice.uk}`,
      }),
      spirituality: makeLocalizedV4(raw.symbolism),
      choices: makeLocalizedV4(raw.upright.advice),
    },
    claimRefs: ['claim-editorial-core'],
    provenance: {
      sourceRefs: ['src-arcana-library-v1', 'src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA Core Library & Editorial Matrix (v4.0 upright)',
    },
    editorialStatus: 'approved',
  };

  const reversed: Interpretation = {
    id: `interp-${card.id}-arcana_editorial-reversed`,
    cardId: card.id,
    traditionId: 'arcana_editorial',
    orientation: 'reversed',
    meaning: makeLocalizedV4(raw.reversed.general),
    light: makeLocalizedV4(raw.upright.advice),
    shadow: makeLocalizedV4(raw.reversed.general),
    motivation: makeLocalizedV4({
      ru: `Запрос на восстановление баланса: ${raw.reversed.warning.ru}`,
      uk: `Запит на відновлення балансу: ${raw.reversed.warning.uk}`,
    }),
    fears: makeLocalizedV4(raw.reversed.warning),
    needs: makeLocalizedV4({
      ru: `Остановиться и пересмотреть искажение темы «${card.name.translations.ru?.text ?? card.slug}».`,
      uk: `Зупинитися й переглянути викривлення теми «${card.name.translations.uk?.text ?? card.slug}».`,
    }),
    resources: makeLocalizedV4(raw.upright.advice),
    limitations: makeLocalizedV4(raw.reversed.general),
    behavior: makeLocalizedV4(raw.reversed.career),
    advice: makeLocalizedV4(raw.upright.advice),
    warning: makeLocalizedV4(raw.reversed.warning),
    reflectionQuestions: [
      makeLocalizedV4({
        ru: `Что именно блокирует естественное проявление карты? (${raw.reversed.warning.ru})`,
        uk: `Що саме блокує природний прояв карти? (${raw.reversed.warning.uk})`,
      }),
    ],
    possibleActions: [makeLocalizedV4(raw.reversed.warning)],
    contexts: {
      general: makeLocalizedV4(raw.reversed.general),
      love: makeLocalizedV4(raw.reversed.love),
      career: makeLocalizedV4(raw.reversed.career),
      finance: makeLocalizedV4(raw.reversed.finance),
      advice: makeLocalizedV4(raw.reversed.warning),
      family: makeLocalizedV4(raw.reversed.love),
      friendship: makeLocalizedV4(raw.reversed.love),
      self_discovery: makeLocalizedV4(raw.reversed.warning),
      creativity: makeLocalizedV4(raw.reversed.career),
      wellbeing: makeLocalizedV4({
        ru: `Сигнал снизить нагрузку и отдохнуть (не медицинский совет): ${raw.reversed.warning.ru}`,
        uk: `Сигнал знизити навантаження та відпочити (не медична порада): ${raw.reversed.warning.uk}`,
      }),
      spirituality: makeLocalizedV4(esoteric ? esoteric.shadowAspect : raw.reversed.general),
      choices: makeLocalizedV4(raw.reversed.warning),
    },
    claimRefs: ['claim-editorial-core'],
    provenance: {
      sourceRefs: ['src-arcana-library-v1', 'src-arcana-expansion-v1', 'src-arcana-editorial-v4'],
      origin: 'editorial_interpretation',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: 'ARCANA Core Library & Editorial Matrix (v4.0 reversed)',
    },
    editorialStatus: 'approved',
  };

  return [upright, reversed];
}

const CLAIM_BY_TRADITION: Record<Exclude<TraditionId, 'arcana_editorial'>, string> = {
  rws: 'claim-rws-symbolism',
  golden_dawn: 'claim-gd-correspondences',
  thoth: 'claim-thoth-tzaddi-swap',
  marseille: 'claim-marseille-pip',
  etteilla: 'claim-etteilla-lineage',
  french_occult: 'claim-french-occult-lineage',
  jungian_lens: 'claim-jungian-lens-disclaimer',
};

function buildCuratedTraditionUpright(
  card: TarotCardV4,
  traditionId: Exclude<TraditionId, 'arcana_editorial' | 'jungian_lens'>
): Interpretation | undefined {
  const override = CURATED_TRADITION_OVERRIDES[`${card.id}::${traditionId}`];
  if (!override) return undefined;

  const traditionNameRu = TRADITIONS_BY_ID[traditionId].name.translations.ru?.text ?? traditionId;
  const traditionNameUk = TRADITIONS_BY_ID[traditionId].name.translations.uk?.text ?? traditionId;
  const traditionNameEn = TRADITIONS_BY_ID[traditionId].name.translations.en?.text ?? traditionId;
  const cardNameRu = card.name.translations.ru?.text ?? card.slug;
  const cardNameUk = card.name.translations.uk?.text ?? card.slug;
  const cardNameEn = card.name.translations.en?.text ?? card.slug;

  return {
    id: `interp-${card.id}-${traditionId}-upright`,
    cardId: card.id,
    traditionId,
    orientation: 'upright',
    meaning: makeLocalizedV4(override.meaning),
    light: makeLocalizedV4(override.light),
    shadow: makeLocalizedV4(override.shadow),
    motivation: makeLocalizedV4(override.light),
    fears: makeLocalizedV4(override.shadow),
    needs: makeLocalizedV4(override.advice),
    resources: makeLocalizedV4(override.light),
    limitations: makeLocalizedV4({
      ru: `В данной версии базы для «${traditionNameRu}» приведена эталонная трактовка без отдельных сферических подразделов.`,
      uk: `У цій версії бази для «${traditionNameUk}» наведено еталонне тлумачення без окремих сферичних підрозділів.`,
      en: `Curated reference reading in ${traditionNameEn}; separate sphere breakdowns are not authored for this entry.`,
    }),
    behavior: makeLocalizedV4(override.meaning),
    advice: makeLocalizedV4(override.advice),
    warning: makeLocalizedV4(override.shadow),
    reflectionQuestions: [
      makeLocalizedV4({
        ru: `Что в подходе «${traditionNameRu}» открывает для вас карта «${cardNameRu}»?`,
        uk: `Що у підході «${traditionNameUk}» відкриває для вас карта «${cardNameUk}»?`,
        en: `What does ${cardNameEn} highlight through ${traditionNameEn}?`,
      }),
    ],
    possibleActions: [makeLocalizedV4(override.advice)],
    contexts: {},
    claimRefs: [CLAIM_BY_TRADITION[traditionId]],
    provenance: {
      sourceRefs: [...TRADITIONS_BY_ID[traditionId].sourceRefs],
      origin: 'primary_source',
      confidence: 'high',
      editorialStatus: 'approved',
      pageOrSection: `Curated Reference Reading (${traditionId})`,
    },
    editorialStatus: 'approved',
  };
}

function buildJungianMajorInterpretations(
  card: TarotCardV4,
  majorEsotericByJsonId: Record<string, ExpansionMajorEsotericEntry>
): Interpretation[] {
  if (card.arcanaType !== 'major') return [];
  const esoteric = majorEsotericByJsonId[card.slug];
  if (!esoteric) return [];

  const cardRu = card.name.translations.ru?.text ?? card.slug;
  const cardUk = card.name.translations.uk?.text ?? card.slug;
  const cardEn = card.name.translations.en?.text ?? card.slug;

  const upright: Interpretation = {
    id: `interp-${card.id}-jungian_lens-upright`,
    cardId: card.id,
    traditionId: 'jungian_lens',
    orientation: 'upright',
    meaning: makeLocalizedV4({
      ru: `Архетип в рефлексивной юнгианской оптике: ${esoteric.jungianArchetype.ru}. Внутренняя задача этапа: осознать этот психический мотив без отождествления с его тенью (${esoteric.shadowAspect.ru}).`,
      uk: `Архетип у рефлексивній юнгіанській оптиці: ${esoteric.jungianArchetype.uk}. Внутрішнє завдання етапу: усвідомити цей психічний мотив без ототожнення з його тінню (${esoteric.shadowAspect.uk}).`,
      en: `Reflective Jungian archetype for ${cardEn}: observe this psychic motif consciously without falling into its shadow polarity.`,
    }),
    light: makeLocalizedV4(esoteric.jungianArchetype),
    shadow: makeLocalizedV4(esoteric.shadowAspect),
    motivation: makeLocalizedV4(esoteric.jungianArchetype),
    fears: makeLocalizedV4(esoteric.shadowAspect),
    needs: makeLocalizedV4({
      ru: `Бережный диалог с архетипом «${esoteric.jungianArchetype.ru}» и наблюдение за темпом: ${esoteric.timing.ru}.`,
      uk: `Дбайливий діалог з архетипом «${esoteric.jungianArchetype.uk}» і спостереження за темпом: ${esoteric.timing.uk}.`,
      en: `Reflective dialogue with the ${cardEn} archetype and mindful awareness of its inner pacing.`,
    }),
    resources: makeLocalizedV4(esoteric.jungianArchetype),
    limitations: makeLocalizedV4({
      ru: 'Метафорическая юнгианская оптика для саморефлексии; не является исторической традицией Таро или клиническим диагнозом.',
      uk: 'Метафорична юнгіанська оптика для саморефлексії; не є історичною традицією Таро або клінічним діагнозом.',
      en: 'Reflective psychological metaphor only; not a historical tarot tradition or clinical test.',
    }),
    behavior: makeLocalizedV4(esoteric.jungianArchetype),
    advice: makeLocalizedV4({
      ru: `Спросите себя, где архетип «${esoteric.jungianArchetype.ru}» ищет зрелого выражения в вашей жизни.`,
      uk: `Запитайте себе, де архетип «${esoteric.jungianArchetype.uk}» шукає зрілого прояву у вашому житті.`,
      en: `Notice where the ${cardEn} archetype asks for conscious integration rather than unconscious reaction.`,
    }),
    warning: makeLocalizedV4(esoteric.shadowAspect),
    reflectionQuestions: [
      makeLocalizedV4({
        ru: `Как в вашей ситуации проявляется светлая или теневая сторона архетипа «${cardRu}»?`,
        uk: `Як у вашій ситуації проявляється світла чи тіньова сторона архетипу «${cardUk}»?`,
        en: `How do the archetypal and shadow poles of ${cardEn} appear in your current experience?`,
      }),
    ],
    possibleActions: [
      makeLocalizedV4({
        ru: `Наблюдайте, когда архетип «${esoteric.jungianArchetype.ru}» переходит в тень: ${esoteric.shadowAspect.ru}.`,
        uk: `Спостерігайте, коли архетип «${esoteric.jungianArchetype.uk}» переходить у тінь: ${esoteric.shadowAspect.uk}.`,
        en: `Track moments when this motif slips into its shadow pole.`,
      }),
    ],
    contexts: {},
    claimRefs: ['claim-jungian-lens-disclaimer'],
    provenance: {
      sourceRefs: ['src-jung-1959', 'src-neher-1996', 'src-jung-archetypes', 'src-arcana-expansion-v1'],
      origin: 'editorial_interpretation',
      confidence: 'medium',
      editorialStatus: 'review',
      pageOrSection: 'ARCANA Reflective Jungian Lens (Major Arcana)',
    },
    editorialStatus: 'review',
  };

  const reversed: Interpretation = {
    ...upright,
    id: `interp-${card.id}-jungian_lens-reversed`,
    orientation: 'reversed',
    meaning: makeLocalizedV4({
      ru: `Теневой полюс в юнгианской оптике (${cardRu}): ${esoteric.shadowAspect.ru}. Архетип «${esoteric.jungianArchetype.ru}» переживает сопротивление, подавление или перекос и просит осознанной интеграции.`,
      uk: `Тіньовий полюс у юнгіанській оптиці (${cardUk}): ${esoteric.shadowAspect.uk}. Архетип «${esoteric.jungianArchetype.uk}» переживає опір, пригнічення або перекіс і потребує усвідомленої інтеграції.`,
      en: `Shadow pole in reflective Jungian lens (${cardEn}): the archetype encounters resistance, suppression, or distortion and asks for conscious integration.`,
    }),
    advice: makeLocalizedV4({
      ru: `Обратите бережное внимание на теневой аспект («${esoteric.shadowAspect.ru}») без самообвинения — в нём скрыт заблокированный ресурс архетипа.`,
      uk: `Зверніть дбайливу увагу на тіньовий аспект («${esoteric.shadowAspect.uk}») без самозвинувачення — у ньому прихований заблокований ресурс.`,
      en: `Observe the shadow pattern with curiosity rather than judgment to reclaim its bound energy.`,
    }),
  };

  return [upright, reversed];
}

const CURATED_ONLY_TRADITIONS: Array<Exclude<TraditionId, 'arcana_editorial' | 'jungian_lens'>> = [
  'rws',
  'golden_dawn',
  'marseille',
  'thoth',
  'etteilla',
  'french_occult',
];

const baseInterpretationsCache = createAsyncCache<Interpretation[]>(async () => {
  const [rawLibrary, cardsV4, expansion, courtRanksByName] = await Promise.all([
    loadRawTarotLibrary(),
    loadCardsV4Array(),
    loadExpansionModule(),
    loadCourtRanksByName(),
  ]);

  const rawBySlug: Record<string, RawLibraryCardFull> = Object.fromEntries(
    (rawLibrary.cards as unknown as RawLibraryCardFull[]).map((c) => [c.id, c])
  );
  const majorEsotericByJsonId = expansion.majorEsotericByJsonId;
  const expansionNumerology = expansion.numerology;

  return cardsV4.flatMap((card) => {
    const list: Interpretation[] = [
      ...buildEditorialInterpretations(card, {
        rawBySlug,
        majorEsotericByJsonId,
        expansionNumerology,
        courtRanksByName,
      }),
    ];
    for (const traditionId of CURATED_ONLY_TRADITIONS) {
      const curated = buildCuratedTraditionUpright(card, traditionId);
      if (curated) {
        list.push(curated);
      }
    }
    list.push(...buildJungianMajorInterpretations(card, majorEsotericByJsonId));
    return list;
  });
});

const interpretationsCache = createAsyncCache<Interpretation[]>(async () => {
  const base = await baseInterpretationsCache.load();
  const existingBaseKeys = new Set(
    base.map((entry) => `${entry.cardId}::${entry.traditionId}::${entry.orientation}`)
  );
  const supplement = await buildSupplementInterpretations(existingBaseKeys);
  return mergeV42ThematicInterpretations([...base, ...supplement]);
});

const interpretationLookupCache = createAsyncCache<Record<string, Interpretation>>(async () => {
  const all = await interpretationsCache.load();
  return Object.fromEntries(
    all.map((entry) => [`${entry.cardId}::${entry.traditionId}::${entry.orientation}`, entry])
  );
});

export function loadBaseInterpretationsV4(): Promise<Interpretation[]> {
  return baseInterpretationsCache.load();
}

export function loadInterpretationsV4(): Promise<Interpretation[]> {
  return interpretationsCache.load();
}

export async function getInterpretationV4(
  cardId: CardIdV4,
  traditionId: TraditionId,
  orientation: 'upright' | 'reversed'
): Promise<{ interpretation: Interpretation | undefined; reversalUnsupported: boolean }> {
  const tradition = TRADITIONS_BY_ID[traditionId];
  if (orientation === 'reversed' && tradition && !tradition.supportsReversed) {
    return {
      interpretation: undefined,
      reversalUnsupported: true,
    };
  }
  const lookup = await interpretationLookupCache.load();
  return {
    interpretation: lookup[`${cardId}::${traditionId}::${orientation}`],
    reversalUnsupported: false,
  };
}
