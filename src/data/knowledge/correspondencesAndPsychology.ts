import type {
  CardIdV4,
  Correspondence,
  CourtRankProfile,
  CourtRankV4,
  NumerologyProfile,
  PsychologyProfile,
  SymbolElement,
} from '../../domain/types/knowledge';
import { loadRawTarotLibrary } from '../tarotLibrary';
import { createAsyncCache } from './asyncCache';
import { loadCardsV4Array } from './cardsV4';
import { loadExpansionModule } from './expansionModule';
import { makeLocalizedV4 } from './localization';
import {
  buildV42Correspondences,
  buildV42PsychologyProfiles,
  buildV42SymbolElements,
} from './v42Loaders';

interface RawCardSymbolSource {
  id: string;
  astrology: string | null;
  symbolism: { ru: string; uk: string };
  upright: { general: { ru: string; uk: string }; advice: { ru: string; uk: string } };
  reversed: { general: { ru: string; uk: string }; warning: { ru: string; uk: string } };
}

const SEPHIROTH_NAMES: Record<number, string> = {
  1: 'Kether',
  2: 'Chokmah',
  3: 'Binah',
  4: 'Chesed',
  5: 'Geburah',
  6: 'Tiphareth',
  7: 'Netzach',
  8: 'Hod',
  9: 'Yesod',
  10: 'Malkuth',
};

// Golden Dawn astrological decans for Minor 2..10 (ordered by suit & number)
const DECAN_TABLE: Record<string, { sign: string; decanIndex: 1 | 2 | 3; rulerPlanet: string; degreeRange: string }> = {
  wands_2: { sign: 'Aries', decanIndex: 1, rulerPlanet: 'Mars', degreeRange: '0°–10°' },
  wands_3: { sign: 'Aries', decanIndex: 2, rulerPlanet: 'Sun', degreeRange: '10°–20°' },
  wands_4: { sign: 'Aries', decanIndex: 3, rulerPlanet: 'Venus', degreeRange: '20°–30°' },
  wands_5: { sign: 'Leo', decanIndex: 1, rulerPlanet: 'Saturn', degreeRange: '0°–10°' },
  wands_6: { sign: 'Leo', decanIndex: 2, rulerPlanet: 'Jupiter', degreeRange: '10°–20°' },
  wands_7: { sign: 'Leo', decanIndex: 3, rulerPlanet: 'Mars', degreeRange: '20°–30°' },
  wands_8: { sign: 'Sagittarius', decanIndex: 1, rulerPlanet: 'Mercury', degreeRange: '0°–10°' },
  wands_9: { sign: 'Sagittarius', decanIndex: 2, rulerPlanet: 'Moon', degreeRange: '10°–20°' },
  wands_10: { sign: 'Sagittarius', decanIndex: 3, rulerPlanet: 'Saturn', degreeRange: '20°–30°' },
  cups_2: { sign: 'Cancer', decanIndex: 1, rulerPlanet: 'Venus', degreeRange: '0°–10°' },
  cups_3: { sign: 'Cancer', decanIndex: 2, rulerPlanet: 'Mercury', degreeRange: '10°–20°' },
  cups_4: { sign: 'Cancer', decanIndex: 3, rulerPlanet: 'Moon', degreeRange: '20°–30°' },
  cups_5: { sign: 'Scorpio', decanIndex: 1, rulerPlanet: 'Mars', degreeRange: '0°–10°' },
  cups_6: { sign: 'Scorpio', decanIndex: 2, rulerPlanet: 'Sun', degreeRange: '10°–20°' },
  cups_7: { sign: 'Scorpio', decanIndex: 3, rulerPlanet: 'Venus', degreeRange: '20°–30°' },
  cups_8: { sign: 'Pisces', decanIndex: 1, rulerPlanet: 'Saturn', degreeRange: '0°–10°' },
  cups_9: { sign: 'Pisces', decanIndex: 2, rulerPlanet: 'Jupiter', degreeRange: '10°–20°' },
  cups_10: { sign: 'Pisces', decanIndex: 3, rulerPlanet: 'Mars', degreeRange: '20°–30°' },
  swords_2: { sign: 'Libra', decanIndex: 1, rulerPlanet: 'Moon', degreeRange: '0°–10°' },
  swords_3: { sign: 'Libra', decanIndex: 2, rulerPlanet: 'Saturn', degreeRange: '10°–20°' },
  swords_4: { sign: 'Libra', decanIndex: 3, rulerPlanet: 'Jupiter', degreeRange: '20°–30°' },
  swords_5: { sign: 'Aquarius', decanIndex: 1, rulerPlanet: 'Venus', degreeRange: '0°–10°' },
  swords_6: { sign: 'Aquarius', decanIndex: 2, rulerPlanet: 'Mercury', degreeRange: '10°–20°' },
  swords_7: { sign: 'Aquarius', decanIndex: 3, rulerPlanet: 'Moon', degreeRange: '20°–30°' },
  swords_8: { sign: 'Gemini', decanIndex: 1, rulerPlanet: 'Jupiter', degreeRange: '0°–10°' },
  swords_9: { sign: 'Gemini', decanIndex: 2, rulerPlanet: 'Mars', degreeRange: '10°–20°' },
  swords_10: { sign: 'Gemini', decanIndex: 3, rulerPlanet: 'Sun', degreeRange: '20°–30°' },
  pentacles_2: { sign: 'Capricorn', decanIndex: 1, rulerPlanet: 'Jupiter', degreeRange: '0°–10°' },
  pentacles_3: { sign: 'Capricorn', decanIndex: 2, rulerPlanet: 'Mars', degreeRange: '10°–20°' },
  pentacles_4: { sign: 'Capricorn', decanIndex: 3, rulerPlanet: 'Sun', degreeRange: '20°–30°' },
  pentacles_5: { sign: 'Taurus', decanIndex: 1, rulerPlanet: 'Mercury', degreeRange: '0°–10°' },
  pentacles_6: { sign: 'Taurus', decanIndex: 2, rulerPlanet: 'Moon', degreeRange: '10°–20°' },
  pentacles_7: { sign: 'Taurus', decanIndex: 3, rulerPlanet: 'Saturn', degreeRange: '20°–30°' },
  pentacles_8: { sign: 'Virgo', decanIndex: 1, rulerPlanet: 'Sun', degreeRange: '0°–10°' },
  pentacles_9: { sign: 'Virgo', decanIndex: 2, rulerPlanet: 'Venus', degreeRange: '10°–20°' },
  pentacles_10: { sign: 'Virgo', decanIndex: 3, rulerPlanet: 'Mercury', degreeRange: '20°–30°' },
};

// Atomic SymbolElements separating deck_specific visual observations from interpretation
const CURATED_DECK_SYMBOLS: Array<{
  cardId: CardIdV4;
  category: SymbolElement['category'];
  visualObservation: { ru: string; uk: string; en?: string };
  interpretation: { ru: string; uk: string; en?: string };
}> = [
  {
    cardId: 'major_00_fool',
    category: 'landscape',
    visualObservation: {
      ru: 'Фигура стоит на самом краю скалы, глядя вверх в солнечное небо, с белой розой в левой руке и маленькой белой собакой у ног.',
      uk: 'Фігура стоїть на самому краю скелі, дивлячись угору в сонячне небо, з білою трояндою в лівій руці та маленьким білим собакою біля ніг.',
      en: 'A figure stands at the cliff edge looking skyward, holding a white rose with a small white dog beside him.',
    },
    interpretation: {
      ru: 'Доверие новому шагу важнее страха падения, а собака символизирует инстинкт и верного спутника на краю неизвестности.',
      uk: 'Довіра новому кроку важливіша за страх падіння, а собака символізує інстинкт і вірного супутника на межі невідомості.',
    },
  },
  {
    cardId: 'major_01_magician',
    category: 'object',
    visualObservation: {
      ru: 'Перед магом на столе лежат четыре символа стихий (жезл, кубок, меч, пентакль), над головой парит горизонтальная восьмёрка (лемниската).',
      uk: 'Перед магом на столі лежать чотири символи стихій (жезл, кубок, меч, пентакль), над головою ширяє лемніската.',
      en: 'Four elemental tools rest on the table while an infinity lemniscate hovers above the Magician’s head.',
    },
    interpretation: {
      ru: 'Все необходимые инструменты уже в наличии; правая рука вверху и левая внизу связывают замысел с конкретным воплощением.',
      uk: 'Усі необхідні інструменти вже є в наявності; жест рук з’єднує задум із конкретним втіленням.',
    },
  },
  {
    cardId: 'minor_swords_03_three',
    category: 'object',
    visualObservation: {
      ru: 'Три меча пронзают красное сердце под серыми дождевыми облаками.',
      uk: 'Три мечі пронизують червоне серце під сірими дощовими хмарами.',
      en: 'Three swords pierce a crimson heart beneath heavy grey rain clouds.',
    },
    interpretation: {
      ru: 'Болезненное, но очищающее прояснение правды: ментальная ясность рассеивает иллюзии ценой эмоциональной уязвимости.',
      uk: 'Болісне, але очисне прояснення правди: ментальна ясність розсіює ілюзії ціною емоційної вразливості.',
    },
  },
  {
    cardId: 'minor_cups_13_queen',
    category: 'object',
    visualObservation: {
      ru: 'Королева сидит у самой кромки воды на каменном троне, держа закрытый орнаментированный кубок с ангелоподобными ручками.',
      uk: 'Королева сидить біля самої кромки води на кам’яному троні, тримаючи закритий орнаментований кубок.',
      en: 'The Queen sits at the water’s edge holding an ornate covered chalice.',
    },
    interpretation: {
      ru: 'Закрытый кубок указывает на глубину внутреннего мира, бережное хранение чувств и зрелую эмпатию без эмоционального растворения.',
      uk: 'Закритий кубок вказує на глибину внутрішнього світу, дбайливе зберігання почуттів і зрілу емпатію.',
    },
  },
];

const COURT_MATURITY: Record<
  CourtRankV4,
  {
    maturity: CourtRankProfile['maturityLevel'];
    archetype: { ru: string; uk: string };
    behavior: { ru: string; uk: string };
    strengths: { ru: string; uk: string };
    shadows: { ru: string; uk: string };
    elemental: { ru: string; uk: string };
  }
> = {
  Page: {
    maturity: 'initiatory',
    archetype: { ru: 'Вестник, ученик, свежий импульс', uk: 'Вісник, учень, свіжий імпульс' },
    behavior: { ru: 'Исследование, вопросы, первые шаги и любопытство.', uk: 'Дослідження, питання, перші кроки та допитливість.' },
    strengths: { ru: 'Искренность, гибкость, готовность учиться без предубеждений.', uk: 'Щирість, гнучкість, готовність вчитися без упереджень.' },
    shadows: { ru: 'Наивность, непоследовательность, страх ответственности.', uk: 'Наївність, непослідовність, страх відповідальності.' },
    elemental: { ru: 'Земля стихии (приземление первого импульса масти).', uk: 'Земля стихії (приземлення першого імпульсу масті).' },
  },
  Knight: {
    maturity: 'active_expressive',
    archetype: { ru: 'Действие, движение, прорыв стихии', uk: 'Дія, рух, прорив стихії' },
    behavior: { ru: 'Решительность, динамика, открытое отстаивание цели.', uk: 'Рішучість, динаміка, відкрите відстоювання мети.' },
    strengths: { ru: 'Смелость, скорость, фокус на результате.', uk: 'Сміливість, швидкість, фокус на результаті.' },
    shadows: { ru: 'Импульсивность, крайности, нетерпимость к задержкам.', uk: 'Імпульсивність, крайнощі, нетерпимість до затримок.' },
    elemental: { ru: 'Огонь стихии (активное движение и напор).', uk: 'Вогонь стихії (активний рух і напір).' },
  },
  Queen: {
    maturity: 'receptive_mastery',
    archetype: { ru: 'Внутренняя зрелость, глубина, удержание пространства', uk: 'Внутрішня зрілість, глибина, утримання простору' },
    behavior: { ru: 'Тонкое понимание, забота, спокойная уверенность изнутри.', uk: 'Тонке розуміння, турбота, спокійна впевненість зсередини.' },
    strengths: { ru: 'Эмпатия, глубина владения мастью, целостность.', uk: 'Емпатія, глибина володіння мастю, цілісність.' },
    shadows: { ru: 'Скрытый контроль, обидчивость, уход в самоизоляцию.', uk: 'Прихований контроль, образливість, ухід у самоізоляцію.' },
    elemental: { ru: 'Вода стихии (внутреннее восприятие и глубина).', uk: 'Вода стихії (внутрішнє сприйняття та глибина).' },
  },
  King: {
    maturity: 'executive_stewardship',
    archetype: { ru: 'Мастерство, ответственность, стратегическое управление', uk: 'Майстерність, відповідальність, стратегічне керування' },
    behavior: { ru: 'Зрелые решения, структура, защита границ и результата.', uk: 'Зрілі рішення, структура, захист меж і результату.' },
    strengths: { ru: 'Авторитет, дальновидность, опора на опыт.', uk: 'Авторитет, далекоглядність, опора на досвід.' },
    shadows: { ru: 'Ригидность, авторитарность, эмоциональная холодность.', uk: 'Ригідність, авторитарність, емоційна холодність.' },
    elemental: { ru: 'Воздух/Огонь лидерства (ясность стратегии и воля).', uk: 'Повітря/Вогонь лідерства (ясність стратегії та воля).' },
  },
};

const correspondencesCache = createAsyncCache<Correspondence[]>(async () => {
  const [rawLibrary, cardsV4, expansion] = await Promise.all([
    loadRawTarotLibrary(),
    loadCardsV4Array(),
    loadExpansionModule(),
  ]);

  const rawById: Record<string, RawCardSymbolSource> = Object.fromEntries(
    (rawLibrary.cards as unknown as RawCardSymbolSource[]).map((c) => [c.id, c])
  );
  const majorEsotericByJsonId = expansion.majorEsotericByJsonId;
  const baseCorrespondences: Correspondence[] = [];

  for (const card of cardsV4) {
    baseCorrespondences.push({
      id: `corr-elem-${card.id}`,
      cardId: card.id,
      traditionId: 'arcana_editorial',
      kind: 'elemental',
      element: card.element,
      claimRefs: ['claim-editorial-core'],
    });

    if (card.arcanaType === 'major') {
      const esoteric = majorEsotericByJsonId[card.slug];
      if (esoteric) {
        const letterMatch = esoteric.hebrewLetter.match(/^([A-Za-z]+)\s*\((.+)\)$/);
        const letterName = letterMatch?.[1] ?? esoteric.hebrewLetter;
        const hebrewChar = letterMatch?.[2] ?? esoteric.hebrewLetter;

        const pathMatch = esoteric.treeOfLifePath.match(/^([A-Za-z]+)\s*[—-]\s*([A-Za-z]+)\s*\((\d+)/);
        const fromSephirah = pathMatch?.[1] ?? 'Kether';
        const toSephirah = pathMatch?.[2] ?? 'Malkuth';
        const pathNumber = Number(pathMatch?.[3] ?? 11 + card.number);

        baseCorrespondences.push({
          id: `corr-gd-hebrew-${card.id}`,
          cardId: card.id,
          traditionId: 'golden_dawn',
          kind: 'hebrew_letter',
          letterName,
          hebrewChar,
          notes:
            card.number === 4
              ? makeLocalizedV4({
                  ru: 'В Golden Dawn Император связан с буквой Heh (Овен); в Таро Тота Кроули переставил её с Tzaddi.',
                  uk: 'У Golden Dawn Імператор пов’язаний із літерою Heh (Овен); у Таро Тота Кроулі переставив її з Tzaddi.',
                  en: 'Golden Dawn assigns Heh (Aries) to The Emperor; Crowley Thoth swaps Heh with Tzaddi.',
                })
              : card.number === 17
                ? makeLocalizedV4({
                    ru: 'В Golden Dawn Звезда связана с буквой Tzaddi (Водолей); в Таро Тота — Heh.',
                    uk: 'У Golden Dawn Зірка пов’язана з літерою Tzaddi (Водолій); у Таро Тота — Heh.',
                    en: 'Golden Dawn assigns Tzaddi (Aquarius) to The Star; Thoth assigns Heh.',
                  })
                : undefined,
          claimRefs: ['claim-gd-correspondences'],
        });

        baseCorrespondences.push({
          id: `corr-gd-path-${card.id}`,
          cardId: card.id,
          traditionId: 'golden_dawn',
          kind: 'tree_of_life_path',
          pathNumber,
          fromSephirah,
          toSephirah,
          label: esoteric.treeOfLifePath,
          claimRefs: ['claim-gd-correspondences'],
        });

        if (card.number === 4) {
          baseCorrespondences.push({
            id: `corr-thoth-hebrew-${card.id}`,
            cardId: card.id,
            traditionId: 'thoth',
            kind: 'hebrew_letter',
            letterName: 'Tzaddi',
            hebrewChar: 'צ',
            notes: makeLocalizedV4({
              ru: 'Перестановка Кроули в «Книге Тота» (Tzaddi = Император / Овен вместо Heh в Golden Dawn).',
              uk: 'Перестановка Кроулі у «Книзі Тота» (Tzaddi = Імператор / Овен замість Heh у Golden Dawn).',
              en: 'Crowley Thoth swap: Tzaddi assigned to The Emperor / Aries instead of Golden Dawn Heh.',
            }),
            claimRefs: ['claim-thoth-tzaddi-swap'],
          });
        } else if (card.number === 17) {
          baseCorrespondences.push({
            id: `corr-thoth-hebrew-${card.id}`,
            cardId: card.id,
            traditionId: 'thoth',
            kind: 'hebrew_letter',
            letterName: 'Heh',
            hebrewChar: 'ה',
            notes: makeLocalizedV4({
              ru: 'Перестановка Кроули в «Книге Тота» (Heh = Звезда / Водолей вместо Tzaddi в Golden Dawn).',
              uk: 'Перестановка Кроулі у «Книзі Тота» (Heh = Зірка / Водолій замість Tzaddi у Golden Dawn).',
              en: 'Crowley Thoth swap: Heh assigned to The Star / Aquarius instead of Golden Dawn Tzaddi.',
            }),
            claimRefs: ['claim-thoth-tzaddi-swap'],
          });
        }

        if (card.number === 0) {
          baseCorrespondences.push({
            id: `corr-fo-hebrew-${card.id}`,
            cardId: card.id,
            traditionId: 'french_occult',
            kind: 'hebrew_letter',
            letterName: 'Shin (в схеме Папюса)',
            hebrewChar: 'ש',
            notes: makeLocalizedV4({
              ru: 'Во французской оккультной школе (Папюс) ненумерованный Шут часто ставится между 20 и 21 с буквой Шин, в отличие от Алеф в Golden Dawn.',
              uk: 'У французькій окультній школі (Папюс) ненумерований Блазень часто ставиться між 20 і 21 з літерою Шин, на відміну від Алеф у Golden Dawn.',
              en: 'French Occultists (Papus) frequently attribute Shin between XX and XXI rather than Golden Dawn Aleph.',
            }),
            claimRefs: ['claim-french-occult-lineage'],
          });
        }
      }

      const raw = rawById[card.slug];
      if (raw?.astrology) {
        const hasPlanet = /Уран|Меркурий|Луна|Венера|Юпитер|Марс|Нептун|Солнце|Плутон|Сатурн/i.test(
          raw.astrology
        );
        if (hasPlanet) {
          baseCorrespondences.push({
            id: `corr-planet-${card.id}`,
            cardId: card.id,
            traditionId: 'arcana_editorial',
            kind: 'planetary',
            planet: raw.astrology,
            claimRefs: ['claim-editorial-core'],
          });
        } else {
          baseCorrespondences.push({
            id: `corr-zodiac-${card.id}`,
            cardId: card.id,
            traditionId: 'arcana_editorial',
            kind: 'zodiac',
            sign: raw.astrology,
            claimRefs: ['claim-editorial-core'],
          });
        }
      }
    } else {
      if (card.number <= 10) {
        baseCorrespondences.push({
          id: `corr-sephirah-${card.id}`,
          cardId: card.id,
          traditionId: 'golden_dawn',
          kind: 'sephirah',
          sephirahNumber: card.number,
          sephirahName: SEPHIROTH_NAMES[card.number] ?? 'Malkuth',
          claimRefs: ['claim-gd-correspondences'],
        });

        if (card.number >= 2) {
          const decan = DECAN_TABLE[`${card.suit}_${card.number}`];
          if (decan) {
            baseCorrespondences.push({
              id: `corr-decan-${card.id}`,
              cardId: card.id,
              traditionId: 'golden_dawn',
              kind: 'astrological_decan',
              sign: decan.sign,
              decanIndex: decan.decanIndex,
              rulerPlanet: decan.rulerPlanet,
              degreeRange: decan.degreeRange,
              claimRefs: ['claim-gd-correspondences'],
            });
          }
        }
      } else {
        const gdCourtElemMap: Record<
          string,
          { elem: 'fire' | 'water' | 'air' | 'earth'; gdRank: string; subRu: string; subUk: string; subEn: string }
        > = {
          king: { elem: 'fire', gdRank: 'Knight', subRu: 'Огонь', subUk: 'Вогонь', subEn: 'Fire' },
          queen: { elem: 'water', gdRank: 'Queen', subRu: 'Вода', subUk: 'Вода', subEn: 'Water' },
          knight: { elem: 'air', gdRank: 'Prince', subRu: 'Воздух', subUk: 'Повітря', subEn: 'Air' },
          page: { elem: 'earth', gdRank: 'Princess', subRu: 'Земля', subUk: 'Земля', subEn: 'Earth' },
        };
        const suitRuMap = { wands: 'Огня', cups: 'Воды', swords: 'Воздуха', pentacles: 'Земли' };
        const suitUkMap = { wands: 'Вогню', cups: 'Води', swords: 'Повітря', pentacles: 'Землі' };
        const suitEnMap = { wands: 'Fire', cups: 'Water', swords: 'Air', pentacles: 'Earth' };
        const gdInfo = gdCourtElemMap[card.rank];
        if (gdInfo) {
          baseCorrespondences.push({
            id: `corr-gd-court-elem-${card.id}`,
            cardId: card.id,
            traditionId: 'golden_dawn',
            kind: 'elemental',
            element: gdInfo.elem,
            notes: makeLocalizedV4(
              {
                ru: `Book T (Golden Dawn): ранг ${gdInfo.gdRank} — ${gdInfo.subRu} стихии ${suitRuMap[card.suit]}.`,
                uk: `Book T (Golden Dawn): ранг ${gdInfo.gdRank} — ${gdInfo.subUk} стихії ${suitUkMap[card.suit]}.`,
                en: `Book T (Golden Dawn): ${gdInfo.gdRank} rank — ${gdInfo.subEn} of ${suitEnMap[card.suit]}.`,
              },
              { statuses: { ru: 'approved', uk: 'approved', en: 'approved' } }
            ),
            claimRefs: ['claim-gd-book-t-supplement'],
          });
        }
      }
    }
  }

  return buildV42Correspondences(baseCorrespondences);
});

const symbolElementsCache = createAsyncCache<SymbolElement[]>(async () => {
  const [rawLibrary, cardsV4] = await Promise.all([
    loadRawTarotLibrary(),
    loadCardsV4Array(),
  ]);

  const rawById: Record<string, RawCardSymbolSource> = Object.fromEntries(
    (rawLibrary.cards as unknown as RawCardSymbolSource[]).map((c) => [c.id, c])
  );

  const baseSymbolElements: SymbolElement[] = cardsV4.flatMap((card) => {
    const raw = rawById[card.slug];
    const baseGeneral: SymbolElement = {
      id: `sym-gen-${card.id}`,
      cardId: card.id,
      category: 'composition',
      scope: 'editorial_general',
      visualObservation: makeLocalizedV4(raw.symbolism),
      interpretation: makeLocalizedV4(raw.upright.general),
      claimRefs: ['claim-editorial-core'],
    };

    const curated = CURATED_DECK_SYMBOLS.filter((s) => s.cardId === card.id).map<SymbolElement>(
      (item, idx) => ({
        id: `sym-rws-${card.id}-${idx + 1}`,
        cardId: card.id,
        category: item.category,
        scope: 'deck_specific',
        deckId: 'deck_arcana_rws',
        visualObservation: makeLocalizedV4(item.visualObservation),
        interpretation: makeLocalizedV4(item.interpretation),
        traditionId: 'rws',
        claimRefs: ['claim-rws-symbolism'],
      })
    );

    return [baseGeneral, ...curated];
  });

  return buildV42SymbolElements(baseSymbolElements);
});

const psychologyProfilesCache = createAsyncCache<PsychologyProfile[]>(async () => {
  const [rawLibrary, cardsV4, expansion] = await Promise.all([
    loadRawTarotLibrary(),
    loadCardsV4Array(),
    loadExpansionModule(),
  ]);

  const rawById: Record<string, RawCardSymbolSource> = Object.fromEntries(
    (rawLibrary.cards as unknown as RawCardSymbolSource[]).map((c) => [c.id, c])
  );
  const majorEsotericByJsonId = expansion.majorEsotericByJsonId;

  const editorialProfiles: PsychologyProfile[] = cardsV4.map((card) => {
    const raw = rawById[card.slug];
    const cardRu = card.name.translations.ru?.text ?? card.slug;
    const cardUk = card.name.translations.uk?.text ?? card.slug;
    const cardEn = card.name.translations.en?.text ?? card.slug;

    return {
      id: `psych-editorial-${card.id}`,
      cardId: card.id,
      traditionId: 'arcana_editorial',
      archetypes: [
        makeLocalizedV4({
          ru: `${cardRu} — образ и урок стихии (${card.element})`,
          uk: `${cardUk} — образ і урок стихії (${card.element})`,
          en: `${cardEn} (${card.element} editorial reflection)`,
        }),
      ],
      innerConflicts: makeLocalizedV4({
        ru: `Баланс между импульсом (${card.keywordsUpright.ru.slice(0, 2).join(', ')}) и риском перекоса (${card.keywordsReversed.ru.slice(0, 2).join(', ')}).`,
        uk: `Баланс між імпульсом (${card.keywordsUpright.uk.slice(0, 2).join(', ')}) та ризиком перекосу (${card.keywordsReversed.uk.slice(0, 2).join(', ')}).`,
      }),
      motivation: makeLocalizedV4(raw.upright.general),
      fears: makeLocalizedV4(raw.reversed.warning),
      needs: makeLocalizedV4(raw.upright.advice),
      defenseStrategies: makeLocalizedV4(raw.reversed.general),
      shadow: makeLocalizedV4(raw.reversed.general),
      resources: makeLocalizedV4(raw.upright.advice),
      development: makeLocalizedV4({
        ru: `Осознанная интеграция редакционного урока карты через практический шаг: ${raw.upright.advice.ru}`,
        uk: `Усвідомлена інтеграція редакційного уроку карти через практичний крок: ${raw.upright.advice.uk}`,
      }),
      reflectionQuestions: [
        makeLocalizedV4({
          ru: `Где в моей текущей ситуации проявляется тема карты «${cardRu}»?`,
          uk: `Де в моїй поточній ситуації проявляється тема карти «${cardUk}»?`,
        }),
      ],
      epistemicNote: makeLocalizedV4({
        ru: 'Авторский психологический слой ARCANA Editorial для личной рефлексии; не является клинической диагностикой или исторической школой Юнга.',
        uk: 'Авторський психологічний шар ARCANA Editorial для особистої рефлексії; не є клінічною діагностикою або історичною школою Юнга.',
        en: 'ARCANA Editorial reflective psychology layer; distinct from classical Jungian Lens and not a clinical test.',
      }),
      claimRefs: ['claim-editorial-core'],
    };
  });

  const jungianProfiles: PsychologyProfile[] = cardsV4.flatMap((card) => {
    if (card.arcanaType !== 'major') return [];
    const esoteric = majorEsotericByJsonId[card.slug];
    if (!esoteric) return [];

    const cardEn = card.name.translations.en?.text ?? card.slug;

    const profile: PsychologyProfile = {
      id: `psych-jungian-${card.id}`,
      cardId: card.id,
      traditionId: 'jungian_lens',
      archetypes: [makeLocalizedV4(esoteric.jungianArchetype)],
      innerConflicts: makeLocalizedV4({
        ru: `Напряжение между осознанием архетипа «${esoteric.jungianArchetype.ru}» и захватом тенью (${esoteric.shadowAspect.ru}).`,
        uk: `Напруга між усвідомленням архетипу «${esoteric.jungianArchetype.uk}» і захопленням тінню (${esoteric.shadowAspect.uk}).`,
        en: `Dynamic tension between conscious integration of ${cardEn} and identification with its Shadow polarity.`,
      }),
      motivation: makeLocalizedV4({
        ru: `Импульс индивидуации через проживание архетипа: ${esoteric.jungianArchetype.ru}.`,
        uk: `Імпульс індивідуації через проживання архетипу: ${esoteric.jungianArchetype.uk}.`,
        en: `Individuation drive expressed through the ${cardEn} archetype.`,
      }),
      fears: makeLocalizedV4(esoteric.shadowAspect),
      needs: makeLocalizedV4({
        ru: `Признание и интеграция теневого полюса («${esoteric.shadowAspect.ru}») с учётом темпа: ${esoteric.timing.ru}.`,
        uk: `Визнання та інтеграція тіньового полюса («${esoteric.shadowAspect.uk}») з урахуванням темпу: ${esoteric.timing.uk}.`,
        en: `Conscious recognition and integration of the Shadow polarity in ${cardEn}.`,
      }),
      defenseStrategies: makeLocalizedV4({
        ru: `Теневое защитное смещение: ${esoteric.shadowAspect.ru}.`,
        uk: `Тіньовий захисний зсув: ${esoteric.shadowAspect.uk}.`,
        en: `Defensive projection or distortion of the ${cardEn} motif.`,
      }),
      shadow: makeLocalizedV4(esoteric.shadowAspect),
      resources: makeLocalizedV4(esoteric.jungianArchetype),
      development: makeLocalizedV4({
        ru: `Диалог Эго и архетипа «${esoteric.jungianArchetype.ru}» без отождествления и вытеснения тени.`,
        uk: `Діалог Его й архетипу «${esoteric.jungianArchetype.uk}» без ототожнення та витіснення тіні.`,
        en: `Dialogue between conscious awareness and the ${cardEn} archetype without Shadow repression.`,
      }),
      reflectionQuestions: [
        makeLocalizedV4({
          ru: `Как в вашей ситуации проявляется светлый полюс архетипа «${esoteric.jungianArchetype.ru}» и где заметна его тень («${esoteric.shadowAspect.ru}»)?`,
          uk: `Як у вашій ситуації проявляється світлий полюс архетипу «${esoteric.jungianArchetype.uk}» і де помітна його тінь («${esoteric.shadowAspect.uk}»)?`,
          en: `Where do the archetypal and Shadow poles of ${cardEn} appear in your reflection?`,
        }),
      ],
      epistemicNote: makeLocalizedV4({
        ru: 'Метафорическая юнгианская оптика (не историческая гадательная традиция и не клиническая диагностика). Заполнена только для 22 Старших Арканов.',
        uk: 'Метафорична юнгіанська оптика (не історична ворожильна традиція і не клінічна діагностика). Заповнена лише для 22 Старших Арканів.',
        en: 'Reflective Jungian lens (not a historical tarot tradition or clinical tool); authored strictly for the 22 Major Arcana.',
      }),
      claimRefs: ['claim-jungian-lens-disclaimer'],
    };

    return [profile];
  });

  return buildV42PsychologyProfiles([...editorialProfiles, ...jungianProfiles]);
});

const numerologyProfilesCache = createAsyncCache<NumerologyProfile[]>(async () => {
  const [cardsV4, expansion] = await Promise.all([
    loadCardsV4Array(),
    loadExpansionModule(),
  ]);
  const expansionNumerology = expansion.numerology;

  return [
    ...Object.entries(expansionNumerology).map(([numKey, entry]) => {
      const n = Number(numKey);
      return {
        id: `num-pip-${n}`,
        targetType: 'number' as const,
        targetRef: String(n),
        system: 'arcana_editorial' as const,
        numberValue: n,
        reduction: {
          formula: n === 10 ? '1 + 0 = 1' : `${n} = ${n}`,
          reducedTo: n === 10 ? 1 : n,
        },
        cycle: {
          cycleName: 'Minor Suit Cycle (Ace to Ten)',
          stage: n,
          totalStages: 10,
        },
        archetype: makeLocalizedV4(entry.archetype),
        meaning: makeLocalizedV4(entry.meaning),
        claimRefs: ['claim-numerology-editorial'],
      };
    }),
    ...cardsV4
      .filter((c) => c.arcanaType === 'major')
      .map((card) => {
        const reduced =
          card.number === 0
            ? 0
            : card.number >= 10
              ? Math.floor(card.number / 10) + (card.number % 10)
              : card.number;
        const finalReduced = reduced >= 10 ? Math.floor(reduced / 10) + (reduced % 10) : reduced;
        return {
          id: `num-major-${card.number}`,
          targetType: 'card' as const,
          targetRef: card.id,
          system: 'general_numerology' as const,
          numberValue: card.number,
          reduction: {
            formula:
              card.number >= 10
                ? `${Math.floor(card.number / 10)} + ${card.number % 10} = ${reduced}`
                : `${card.number}`,
            reducedTo: finalReduced,
          },
          cycle: {
            cycleName: 'Fool’s Journey (0–21)',
            stage: card.number,
            totalStages: 21,
          },
          archetype: makeLocalizedV4(
            expansionNumerology[String(finalReduced === 0 ? 1 : finalReduced)]?.archetype ?? {
              ru: 'Обнуление и открытый потенциал',
              uk: 'Обнулення та відкритий потенціал',
            }
          ),
          meaning: makeLocalizedV4({
            ru: `Аркан №${card.number} (${card.romanNumeral}): нумерологическая редукция к ${finalReduced}.`,
            uk: `Аркан №${card.number} (${card.romanNumeral}): нумерологічна редукція до ${finalReduced}.`,
          }),
          claimRefs: ['claim-numerology-editorial'],
        };
      }),
  ];
});

const courtRankProfilesCache = createAsyncCache<CourtRankProfile[]>(async () => {
  const expansion = await loadExpansionModule();
  return (['Page', 'Knight', 'Queen', 'King'] as CourtRankV4[]).map((rank) => {
    const matrix = expansion.courtMatrix.ranks[rank];
    const meta = COURT_MATURITY[rank];
    return {
      id: `court-rank-${rank.toLowerCase()}`,
      rank,
      archetype: makeLocalizedV4(meta.archetype),
      maturityLevel: meta.maturity,
      behaviorStyle: makeLocalizedV4(meta.behavior),
      strengths: makeLocalizedV4(meta.strengths),
      shadowPatterns: makeLocalizedV4(meta.shadows),
      elementalAssociations: makeLocalizedV4(meta.elemental),
      asPerson: makeLocalizedV4(matrix.asPerson),
      asEvent: makeLocalizedV4(matrix.asEvent),
      asAdvice: makeLocalizedV4(matrix.asAdvice),
      claimRefs: ['claim-numerology-editorial'],
    };
  });
});

const courtRanksByNameCache = createAsyncCache<Record<CourtRankV4, CourtRankProfile>>(async () => {
  const profiles = await courtRankProfilesCache.load();
  return Object.fromEntries(profiles.map((p) => [p.rank, p])) as Record<CourtRankV4, CourtRankProfile>;
});

export function loadCorrespondences(): Promise<Correspondence[]> {
  return correspondencesCache.load();
}

export function loadSymbolElements(): Promise<SymbolElement[]> {
  return symbolElementsCache.load();
}

export function loadPsychologyProfiles(): Promise<PsychologyProfile[]> {
  return psychologyProfilesCache.load();
}

export function loadNumerologyProfiles(): Promise<NumerologyProfile[]> {
  return numerologyProfilesCache.load();
}

export function loadCourtRankProfiles(): Promise<CourtRankProfile[]> {
  return courtRankProfilesCache.load();
}

export function loadCourtRanksByName(): Promise<Record<CourtRankV4, CourtRankProfile>> {
  return courtRanksByNameCache.load();
}
