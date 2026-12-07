import rawLibrary from '../../../public/assets/aistudio/tarot-library-arcana_dfde446d.json';
import type {
  CardIdV4,
  Interpretation,
  TarotCardV4,
  TraditionId,
} from '../../domain/types/knowledge';
import { CARDS_V4 } from './cardsV4';
import {
  COURT_RANKS_BY_NAME,
} from './correspondencesAndPsychology';
import {
  EXPANSION_NUMEROLOGY,
  MAJOR_ESOTERIC_BY_JSON_ID,
} from './expansionModule';
import { makeLocalizedV4 } from './localization';
import { TRADITIONS_BY_ID } from './traditionsAndDecks';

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

const rawBySlug: Record<string, RawLibraryCardFull> = Object.fromEntries(
  (rawLibrary as { cards: RawLibraryCardFull[] }).cards.map((c) => [c.id, c])
);

const CURATED_TRADITION_OVERRIDES: Partial<
  Record<string, { meaning: { ru: string; uk: string; en?: string }; advice?: { ru: string; uk: string } }>
> = {
  'major_00_fool::rws': {
    meaning: {
      ru: 'Уэйт описывает юношу на краю пропасти с белой розой — как образ духа в поисках опыта, ещё не скованного страхом.',
      uk: 'Вейт описує юнака на краю прірви з білою трояндою — як образ духу в пошуках досвіду, ще не скутого страхом.',
      en: 'In Waite’s RWS key, The Fool stands at the precipice with a white rose as spirit entering experience.',
    },
  },
  'major_00_fool::golden_dawn': {
    meaning: {
      ru: 'В Golden Dawn 0-й Аркан (Алеф, путь Кетер — Хокма) — чистое дыхание духа и первичная стихия Воздуха перед проявлением формы.',
      uk: 'У Golden Dawn 0-й Аркан (Алеф, шлях Кетер — Хокма) — чистий подих духу й первинна стихія Повітря перед проявом форми.',
    },
  },
  'major_00_fool::thoth': {
    meaning: {
      ru: 'В Таро Тота Кроули трактует Шута (Aleph) как тишину и творческий вакуум, из которого рождается парадокс творения; перевёртывание не используется.',
      uk: 'У Таро Тота Кроулі тлумачить Блазня (Aleph) як тишу та творчий вакуум, з якого народжується парадокс творення; перевертання не використовується.',
    },
  },
  'major_00_fool::marseille': {
    meaning: {
      ru: 'В Марсельском Таро Le Mat не имеет номера: он проходит сквозь все карты, символизируя движение, свободу и выход за границы старого порядка.',
      uk: 'У Марсельському Таро Le Mat не має номера: він проходить крізь усі карти, символізуючи рух, свободу і вихід за межі старого порядку.',
    },
  },
  'major_00_fool::french_occult': {
    meaning: {
      ru: 'У Папюса и французских оккультистов ненумерованный Шут часто занимает место перед или после XXI как символ инстинктивного вихря и буквы Шин.',
      uk: 'У Папюса й французьких окультистів ненумерований Блазень часто посідає місце біля XXI як символ вихору та літери Шин.',
    },
  },
  'major_00_fool::etteilla': {
    meaning: {
      ru: 'В традиции Эттейлы карта акцентирует неразумность, рассеянность или внезапный порыв в земных делах — трактовка сугубо практично-гадательная.',
      uk: 'У традиції Еттейли карта акцентує нерозважливість, неуважність або раптовий порив у земних справах.',
    },
  },
  'major_01_magician::thoth': {
    meaning: {
      ru: 'В Таро Тота это Маг (The Magus, Beth, Меркурий): передатчик воли через слово, символ и быструю трансформацию иллюзии в намерение.',
      uk: 'У Таро Тота це The Magus (Beth, Меркурій): провідник волі через слово, символ і швидку трансформацію наміру.',
    },
  },
  'major_01_magician::marseille': {
    meaning: {
      ru: 'В Марсельском Таро Le Bateleur — ремесленник с открытыми инструментами на столе: всё впереди, главное — начать дело руками.',
      uk: 'У Марсельському Таро Le Bateleur — майстер із розкладеними інструментами на столі: усе попереду, головне — почати справу руками.',
    },
  },
  'minor_swords_03_three::rws': {
    meaning: {
      ru: 'Классический сюжет RWS (три меча и сердце под дождём): ясная, хотя и болезненная правда, освобождающая от самообмана.',
      uk: 'Класичний сюжет RWS (три мечі та серце під дощем): ясна, хоча й болісна правда, що звільняє від самообману.',
    },
  },
  'minor_cups_13_queen::rws': {
    meaning: {
      ru: 'Уэйт подчёркивает в Королеве Кубков чистое зеркало воображения и сочувствия, требующее опоры на реальность, а не ухода в грёзы.',
      uk: 'Вейт підкреслює в Королеві Кубків чисте дзеркало уяви та співчуття, яке потребує опори на реальність.',
    },
  },
};

function buildEditorialInterpretations(card: TarotCardV4): Interpretation[] {
  const raw = rawBySlug[card.slug];
  const esoteric = card.arcanaType === 'major' ? MAJOR_ESOTERIC_BY_JSON_ID[card.slug] : undefined;
  const numEntry =
    card.arcanaType === 'minor' && card.number <= 10
      ? EXPANSION_NUMEROLOGY[String(card.number)]
      : undefined;
  const courtRankName =
    card.arcanaType === 'minor' && card.number >= 11
      ? ((card.rank.charAt(0).toUpperCase() + card.rank.slice(1)) as 'Page' | 'Knight' | 'Queen' | 'King')
      : undefined;
  const courtEntry = courtRankName ? COURT_RANKS_BY_NAME[courtRankName] : undefined;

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
        ? `Ранг двору: ${courtEntry.asAdvice.translations.uk?.text ?? ''}`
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
  };

  return [upright, reversed];
}

function buildTraditionInterpretation(
  card: TarotCardV4,
  traditionId: Exclude<TraditionId, 'arcana_editorial'>,
  orientation: 'upright' | 'reversed'
): Interpretation {
  const raw = rawBySlug[card.slug];
  const esoteric = card.arcanaType === 'major' ? MAJOR_ESOTERIC_BY_JSON_ID[card.slug] : undefined;
  const override = CURATED_TRADITION_OVERRIDES[`${card.id}::${traditionId}`];
  const traditionNameRu = TRADITIONS_BY_ID[traditionId].name.translations.ru?.text ?? traditionId;
  const traditionNameUk = TRADITIONS_BY_ID[traditionId].name.translations.uk?.text ?? traditionId;

  const baseMeaningRu =
    orientation === 'upright'
      ? override?.meaning.ru ??
        (traditionId === 'jungian_lens' && esoteric
          ? `Юнгианская оптика: архетип «${esoteric.jungianArchetype.ru}». ${raw.upright.general.ru}`
          : `${traditionNameRu}: ${raw.upright.general.ru}`)
      : `${traditionNameRu} (перевёрнутое положение): ${raw.reversed.general.ru}`;

  const baseMeaningUk =
    orientation === 'upright'
      ? override?.meaning.uk ??
        (traditionId === 'jungian_lens' && esoteric
          ? `Юнгіанська оптика: архетип «${esoteric.jungianArchetype.uk}». ${raw.upright.general.uk}`
          : `${traditionNameUk}: ${raw.upright.general.uk}`)
      : `${traditionNameUk} (перевернуте положення): ${raw.reversed.general.uk}`;

  const claimMap: Record<Exclude<TraditionId, 'arcana_editorial'>, string> = {
    rws: 'claim-rws-symbolism',
    golden_dawn: 'claim-gd-correspondences',
    thoth: 'claim-thoth-tzaddi-swap',
    marseille: 'claim-marseille-pip',
    etteilla: 'claim-etteilla-lineage',
    french_occult: 'claim-french-occult-lineage',
    jungian_lens: 'claim-jungian-lens-disclaimer',
  };

  return {
    id: `interp-${card.id}-${traditionId}-${orientation}`,
    cardId: card.id,
    traditionId,
    orientation,
    meaning: makeLocalizedV4({ ru: baseMeaningRu, uk: baseMeaningUk, en: override?.meaning.en }),
    light: makeLocalizedV4(raw.upright.general),
    shadow: makeLocalizedV4(esoteric ? esoteric.shadowAspect : raw.reversed.general),
    motivation: makeLocalizedV4(raw.upright.general),
    fears: makeLocalizedV4(raw.reversed.warning),
    needs: makeLocalizedV4(raw.upright.advice),
    resources: makeLocalizedV4(raw.upright.advice),
    limitations: makeLocalizedV4(raw.reversed.warning),
    behavior: makeLocalizedV4(orientation === 'upright' ? raw.upright.career : raw.reversed.career),
    advice: makeLocalizedV4(override?.advice ?? raw.upright.advice),
    warning: makeLocalizedV4(raw.reversed.warning),
    reflectionQuestions: [
      makeLocalizedV4({
        ru: `Что в оптике «${traditionNameRu}» подсвечивает для вас карта «${card.name.translations.ru?.text ?? card.slug}»?`,
        uk: `Що в оптиці «${traditionNameUk}» підсвічує для вас карта «${card.name.translations.uk?.text ?? card.slug}»?`,
      }),
    ],
    possibleActions: [makeLocalizedV4(orientation === 'upright' ? raw.upright.advice : raw.reversed.warning)],
    contexts: {
      general: makeLocalizedV4({ ru: baseMeaningRu, uk: baseMeaningUk }),
      love: makeLocalizedV4(orientation === 'upright' ? raw.upright.love : raw.reversed.love),
      career: makeLocalizedV4(orientation === 'upright' ? raw.upright.career : raw.reversed.career),
      finance: makeLocalizedV4(orientation === 'upright' ? raw.upright.finance : raw.reversed.finance),
      advice: makeLocalizedV4(orientation === 'upright' ? raw.upright.advice : raw.reversed.warning),
    },
    claimRefs: [claimMap[traditionId]],
  };
}

const SECONDARY_TRADITIONS: Exclude<TraditionId, 'arcana_editorial'>[] = [
  'rws',
  'golden_dawn',
  'marseille',
  'thoth',
  'etteilla',
  'french_occult',
  'jungian_lens',
];

export const INTERPRETATIONS_V4: Interpretation[] = CARDS_V4.flatMap((card) => {
  const list: Interpretation[] = [...buildEditorialInterpretations(card)];
  for (const traditionId of SECONDARY_TRADITIONS) {
    list.push(buildTraditionInterpretation(card, traditionId, 'upright'));
    // Strictly do NOT generate reversed interpretations for traditions that omit reversals
    if (TRADITIONS_BY_ID[traditionId].supportsReversed) {
      list.push(buildTraditionInterpretation(card, traditionId, 'reversed'));
    }
  }
  return list;
});

const INTERPRETATION_LOOKUP: Record<string, Interpretation> = Object.fromEntries(
  INTERPRETATIONS_V4.map((entry) => [`${entry.cardId}::${entry.traditionId}::${entry.orientation}`, entry])
);

export function getInterpretationV4(
  cardId: CardIdV4,
  traditionId: TraditionId,
  orientation: 'upright' | 'reversed'
): { interpretation: Interpretation | undefined; reversalUnsupported: boolean } {
  const tradition = TRADITIONS_BY_ID[traditionId];
  if (orientation === 'reversed' && tradition && !tradition.supportsReversed) {
    return {
      interpretation: INTERPRETATION_LOOKUP[`${cardId}::${traditionId}::upright`],
      reversalUnsupported: true,
    };
  }
  return {
    interpretation:
      INTERPRETATION_LOOKUP[`${cardId}::${traditionId}::${orientation}`] ??
      INTERPRETATION_LOOKUP[`${cardId}::arcana_editorial::${orientation}`],
    reversalUnsupported: false,
  };
}
