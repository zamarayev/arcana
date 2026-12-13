import { getCard, getInterpretation, resolveText } from '../adapters/knowledgeAdapter';
import { loadCardsById } from '../data/cards';
import { loadExpansionModule } from '../data/knowledge/expansionModule';
import { loadSynthesisRulesV4 } from '../data/knowledge/synthesisRules';
import {
  ELEMENT_LABELS,
  loadTarotLibrary,
} from '../data/tarotLibrary';
import { evaluateSynthesisRules, type SynthesisEvalItem } from '../engine/synthesis/astSynthesis';
import { buildEditorialEnglishFallback } from './deck';
import type {
  DrawnCardRecord,
  ElementInteractionInsight,
  LocalizedText,
  MatchedCardCombination,
  OrientationInteractionInsight,
  ReadingSynthesis,
  TarotCard,
  TarotElement,
} from './types';
import type { InterpretationContextKey, TraditionId } from './types/knowledge';

interface SynthesisInputItem {
  cardId: string;
  orientation: DrawnCardRecord['orientation'];
  revealOrder: number;
  positionName?: LocalizedText;
}

export interface SynthesizeReadingOptions {
  traditionId?: TraditionId;
  contextKey?: InterpretationContextKey;
  spreadName?: LocalizedText;
  question?: string;
}

interface ResolvedDrawItem {
  card: TarotCard;
  orientation: DrawnCardRecord['orientation'];
  revealOrder: number;
  positionName?: LocalizedText;
}

const ELEMENT_KEY_MAP: Record<TarotElement, 'fire' | 'water' | 'air' | 'earth'> = {
  Огонь: 'fire',
  Вода: 'water',
  Воздух: 'air',
  Земля: 'earth',
};

const EN_ELEMENT_LABELS: Record<TarotElement, string> = {
  Огонь: 'Fire',
  Вода: 'Water',
  Воздух: 'Air',
  Земля: 'Earth',
};

const EN_ORIENTATION_INTERACTIONS: Record<
  'upright + upright' | 'upright + reversed' | 'reversed + upright' | 'reversed + reversed',
  string
> = {
  'upright + upright': 'Open, direct flow of energy; dynamics develop naturally.',
  'upright + reversed': 'Initial momentum faces an internal brake, delay, or inner doubt.',
  'reversed + upright': 'Overcoming an inward block brings a clear path forward.',
  'reversed + reversed': 'Deep internal resistance calls for pause, honesty, and recalibration.',
};

const EN_ELEMENT_SYNERGY_NOTE: Record<'high' | 'tension' | 'moderate', string> = {
  high: 'Natural resonance amplifies shared momentum between these elements.',
  tension: 'Dynamic friction between these elements asks for conscious integration.',
  moderate: 'Measured interplay balances complementary tempos and perspectives.',
};

export function isSynthesisSupportedForTradition(traditionId: TraditionId): boolean {
  return traditionId === 'arcana_editorial' || traditionId === 'rws';
}

export async function synthesizeReading(
  drawnCards: SynthesisInputItem[],
  options: SynthesizeReadingOptions = {}
): Promise<ReadingSynthesis | undefined> {
  const traditionId: TraditionId = options.traditionId ?? 'arcana_editorial';
  if (!isSynthesisSupportedForTradition(traditionId) || drawnCards.length < 2) {
    return undefined;
  }

  const [cardsById, library, expansion, synthesisRulesV4] = await Promise.all([
    loadCardsById(),
    loadTarotLibrary(),
    loadExpansionModule(),
    loadSynthesisRulesV4(),
  ]);

  const ordered: ResolvedDrawItem[] = [...drawnCards]
    .sort((a, b) => a.revealOrder - b.revealOrder)
    .map((item): ResolvedDrawItem | null => {
      const card = cardsById[item.cardId];
      if (!card) return null;
      return {
        card,
        orientation: item.orientation,
        revealOrder: item.revealOrder,
        positionName: item.positionName,
      };
    })
    .filter((entry): entry is ResolvedDrawItem => entry !== null);

  if (ordered.length < 2) {
    return undefined;
  }

  const contextKey: InterpretationContextKey = options.contextKey ?? 'general';
  const resolvedCardsV4 = await Promise.all(ordered.map((item) => getCard(item.card.id)));

  // Build AST evaluation items once for both curated combinations and dynamic AST rules
  const astItems: SynthesisEvalItem[] = ordered
    .map((item, idx) => {
      const cardV4 = resolvedCardsV4[idx];
      if (!cardV4) return null;
      return {
        card: cardV4,
        orientation: item.orientation,
        revealOrder: item.revealOrder,
      };
    })
    .filter((entry): entry is SynthesisEvalItem => entry !== null);

  const matchedAstRules = evaluateSynthesisRules(synthesisRulesV4, {
    items: astItems,
    traditionId,
    contextKey,
  });

  // 1. Match curated_combination rules (legacy 16 EN-enriched + v4.2 60 multi-tradition pairs)
  const keyCombinations: MatchedCardCombination[] = [];
  const seenCombos = new Set<string>();
  const itemByV4Id = new Map<string, ResolvedDrawItem>();
  ordered.forEach((item, idx) => {
    const cardV4 = resolvedCardsV4[idx];
    if (cardV4 && !itemByV4Id.has(cardV4.id)) {
      itemByV4Id.set(cardV4.id, item);
    }
  });

  for (const rule of matchedAstRules) {
    if (rule.kind !== 'curated_combination' || rule.condition.op !== 'has_pair') continue;
    const itemA = itemByV4Id.get(rule.condition.cardA);
    const itemB = itemByV4Id.get(rule.condition.cardB);
    if (!itemA || !itemB) continue;

    const first = itemA.revealOrder <= itemB.revealOrder ? itemA : itemB;
    const second = itemA.revealOrder <= itemB.revealOrder ? itemB : itemA;
    const comboKey = [first.card.id, second.card.id].sort().join('+');
    if (seenCombos.has(comboKey)) continue;
    seenCombos.add(comboKey);

    keyCombinations.push({
      ruleId: rule.id,
      cards: [first.card.id, second.card.id],
      cardNames: [first.card.name, second.card.name],
      positionOrders: [first.revealOrder, second.revealOrder],
      interactionType: rule.interactionType,
      theme: {
        ru: resolveText(rule.theme, 'ru').text,
        uk: resolveText(rule.theme, 'uk').text,
        en: resolveText(rule.theme, 'en').text,
      },
      meaning: {
        ru: resolveText(rule.explanation, 'ru').text,
        uk: resolveText(rule.explanation, 'uk').text,
        en: resolveText(rule.explanation, 'en').text,
      },
      ...(rule.provenance ? { provenance: rule.provenance } : {}),
    });
  }

  // 2. Arcana balance rule from synthesisRules.arcana_interactions & expansion ratio bands
  let majorCount = 0;
  let minorCount = 0;
  for (const item of ordered) {
    if (item.card.arcanaType === 'major') {
      majorCount += 1;
    } else {
      minorCount += 1;
    }
  }

  const arcanaKind: ReadingSynthesis['arcanaRule']['kind'] =
    majorCount > 0 && minorCount === 0
      ? 'major + major'
      : majorCount > 0 && minorCount > 0
        ? 'major + minor'
        : 'minor + minor';

  const matchedArcanaRule = library.synthesisRules.arcana_interactions.find(
    (entry) => entry.pair === arcanaKind
  );

  const arcanaRule: ReadingSynthesis['arcanaRule'] = {
    kind: arcanaKind,
    majorCount,
    minorCount,
    text: matchedArcanaRule?.rule
      ? {
          ru: matchedArcanaRule.rule.ru,
          uk: matchedArcanaRule.rule.uk,
          en:
            arcanaKind === 'major + major'
              ? 'Major Arcana only: highlights long-term turning points and core life themes.'
              : arcanaKind === 'major + minor'
                ? 'Major + Minor blend: connects pivotal life lessons with practical daily choices.'
                : 'Minor Arcana only: everyday dynamics that respond directly to concrete action.',
        }
      : { ru: '', uk: '', en: '' },
  };

  const expansionAnalysisRules = expansion.analysisRules;
  const ratioIndex = majorCount === 0 ? 0 : majorCount <= 2 ? 1 : 2;
  const ratioBandCode: '0' | '1-2' | '3+' = majorCount === 0 ? '0' : majorCount <= 2 ? '1-2' : '3+';
  const majorArcanaRatioBand: ReadingSynthesis['majorArcanaRatioBand'] = {
    band: ratioBandCode,
    explanation: {
      ru: expansionAnalysisRules.majorArcanaRatio.ru[ratioIndex] ?? '',
      uk: expansionAnalysisRules.majorArcanaRatio.uk[ratioIndex] ?? '',
      en:
        ratioBandCode === '0'
          ? '0 Major Arcana: everyday situation where personal choice and small steps decide the outcome.'
          : ratioBandCode === '1-2'
            ? '1–2 Major Arcana: important life themes woven into practical everyday choices.'
            : '3+ Major Arcana: high archetypal density marking a major turning point.',
    },
  };

  // 3. Element counts, dignities & element_interactions
  const elementCounts = new Map<TarotElement, number>();
  const englishElementCounts: Record<'fire' | 'water' | 'air' | 'earth', number> = {
    fire: 0,
    water: 0,
    air: 0,
    earth: 0,
  };

  for (const item of ordered) {
    elementCounts.set(
      item.card.elementKey,
      (elementCounts.get(item.card.elementKey) ?? 0) + 1
    );
    englishElementCounts[ELEMENT_KEY_MAP[item.card.elementKey]] += 1;
  }

  let dominantElement: ReadingSynthesis['dominantElement'];
  let topCount = 0;
  for (const [elKey, count] of elementCounts.entries()) {
    if (count > topCount) {
      topCount = count;
      dominantElement = {
        key: elKey,
        label: {
          ...ELEMENT_LABELS[elKey],
          en: EN_ELEMENT_LABELS[elKey],
        },
        count,
      };
    }
  }

  const missingElements = (['fire', 'water', 'air', 'earth'] as const).filter(
    (k) => englishElementCounts[k] === 0
  );

  const dignityNotes: LocalizedText[] = [];
  if (englishElementCounts.fire >= 2) {
    dignityNotes.push({
      ru: `Огонь (Жезлы ≥ 2): ситуация требует быстрых действий и инициативы; берегитесь спешки и выгорания.`,
      uk: `Вогонь (Жезли ≥ 2): ситуація вимагає швидких дій та ініціативи; уникайте поспіху й вигорання.`,
      en: 'Fire dominance (Wands): surge of initiative and drive; watch against haste or burnout.',
    });
  }
  if (englishElementCounts.water >= 2) {
    dignityNotes.push({
      ru: `Вода (Кубки ≥ 2): доминируют эмоции, чувства и отношения; отделяйте интуицию от проекций.`,
      uk: `Вода (Кубки ≥ 2): домінують емоції, почуття та стосунки; відокремлюйте інтуїцію від проєкцій.`,
      en: 'Water dominance (Cups): deep emotional sensitivity and intuition; separate feelings from projection.',
    });
  }
  if (englishElementCounts.air >= 2) {
    dignityNotes.push({
      ru: `Воздух (Мечи ≥ 2): фокус на анализе, переговорах или ментальном напряжении.`,
      uk: `Повітря (Мечі ≥ 2): фокус на аналізі, переговорах або ментальній напрузі.`,
      en: 'Air dominance (Swords): analytical focus and communication; watch against overthinking.',
    });
  }
  if (englishElementCounts.earth >= 2) {
    dignityNotes.push({
      ru: `Земля (Пентакли ≥ 2): фокус на деньгах, практических результатах, быте и здоровье.`,
      uk: `Земля (Пентаклі ≥ 2): фокус на грошах, практичних результатах, побуті та здоров’ї.`,
      en: 'Earth dominance (Pentacles): focus on tangible results, health, and financial stability.',
    });
  }
  if (dignityNotes.length === 0 && dominantElement) {
    dignityNotes.push({
      ru: expansionAnalysisRules.elementalDignities.ru[0] ?? '',
      uk: expansionAnalysisRules.elementalDignities.uk[0] ?? '',
      en: 'Evaluate the leading suit/element across positions to gauge pace, emotion, analysis, or tangible grounding.',
    });
  }
  if (missingElements.length > 0 && ordered.length >= 3) {
    const missNamesRu = missingElements
      .map((el) =>
        el === 'fire' ? 'Огонь' : el === 'water' ? 'Вода' : el === 'air' ? 'Воздух' : 'Земля'
      )
      .join(', ');
    const missNamesUk = missingElements
      .map((el) =>
        el === 'fire' ? 'Вогонь' : el === 'water' ? 'Вода' : el === 'air' ? 'Повітря' : 'Земля'
      )
      .join(', ');
    const missNamesEn = missingElements
      .map((el) => el.charAt(0).toUpperCase() + el.slice(1))
      .join(', ');
    dignityNotes.push({
      ru: `${expansionAnalysisRules.elementalDignities.ru[1] ?? ''} Отсутствует: ${missNamesRu}.`.trim(),
      uk: `${expansionAnalysisRules.elementalDignities.uk[1] ?? ''} Відсутня: ${missNamesUk}.`.trim(),
      en: `Missing element blind-spot: ${missNamesEn}.`,
    });
  }

  const elementInteractions: ElementInteractionInsight[] = [];
  const seenElementPairs = new Set<string>();

  const registerElementPair = (elA: TarotElement, elB: TarotElement) => {
    if (elA === elB) return;
    const pairKey = [elA, elB].sort().join('+');
    if (seenElementPairs.has(pairKey)) return;
    const rule = library.synthesisRules.element_interactions.find(
      (entry) =>
        (entry.elements[0] === elA && entry.elements[1] === elB) ||
        (entry.elements[0] === elB && entry.elements[1] === elA)
    );
    if (!rule) return;
    seenElementPairs.add(pairKey);
    const elLabelA = EN_ELEMENT_LABELS[rule.elements[0]];
    const elLabelB = EN_ELEMENT_LABELS[rule.elements[1]];
    elementInteractions.push({
      elements: rule.elements,
      elementsLocalized: [
        { ...ELEMENT_LABELS[rule.elements[0]], en: elLabelA },
        { ...ELEMENT_LABELS[rule.elements[1]], en: elLabelB },
      ],
      synergy: rule.synergy,
      text: {
        ru: rule.ru,
        uk: rule.uk,
        en: `${elLabelA} + ${elLabelB}: ${EN_ELEMENT_SYNERGY_NOTE[rule.synergy]}`,
      },
    });
  };

  for (let i = 0; i < ordered.length - 1; i += 1) {
    registerElementPair(ordered[i].card.elementKey, ordered[i + 1].card.elementKey);
  }
  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      registerElementPair(ordered[i].card.elementKey, ordered[j].card.elementKey);
    }
  }

  // 4. Orientation transitions
  const orientationInteractions: OrientationInteractionInsight[] = [];
  const seenOrientations = new Set<string>();

  for (let i = 0; i < ordered.length - 1; i += 1) {
    const first = ordered[i];
    const second = ordered[i + 1];
    const pairKey =
      `${first.orientation} + ${second.orientation}` as keyof typeof library.synthesisRules.orientation_interactions;
    if (seenOrientations.has(pairKey)) continue;
    const ruleText = library.synthesisRules.orientation_interactions[pairKey];
    if (!ruleText) continue;
    seenOrientations.add(pairKey);
    orientationInteractions.push({
      pair: pairKey,
      positionOrders: [first.revealOrder, second.revealOrder],
      text: {
        ...ruleText,
        en: ruleText.en ?? EN_ORIENTATION_INTERACTIONS[pairKey],
      },
    });
  }

  // 5. Declarative AST synthesis insights (Knowledge v4 + v4.2 dynamic rules)
  const dynamicInsights: NonNullable<ReadingSynthesis['dynamicInsights']> = matchedAstRules
    .filter((r) => r.kind === 'dynamic_rule')
    .slice(0, 5)
    .map((r) => ({
      ruleId: r.id,
      interactionType: r.interactionType,
      theme: {
        ru: resolveText(r.theme, 'ru').text,
        uk: resolveText(r.theme, 'uk').text,
        en: resolveText(r.theme, 'en').text,
      },
      explanation: {
        ru: resolveText(r.explanation, 'ru').text,
        uk: resolveText(r.explanation, 'uk').text,
        en: resolveText(r.explanation, 'en').text,
      },
      advice: {
        ru: resolveText(r.advice, 'ru').text,
        uk: resolveText(r.advice, 'uk').text,
        en: resolveText(r.advice, 'en').text,
      },
    }));

  // 6. Structured synthesis prompt payload from expansion rules (client-side template, zero external API)
  const cardsListRu = ordered
    .map(
      (o) =>
        `${o.revealOrder}. ${o.positionName?.ru ?? `Позиция ${o.revealOrder}`}: ${o.card.name.ru} (${
          o.orientation === 'upright' ? 'прямая' : 'перевёрнутая'
        })`
    )
    .join('\n');
  const cardsListUk = ordered
    .map(
      (o) =>
        `${o.revealOrder}. ${o.positionName?.uk ?? `Позиція ${o.revealOrder}`}: ${o.card.name.uk} (${
          o.orientation === 'upright' ? 'пряма' : 'перевернута'
        })`
    )
    .join('\n');
  const cardsListEn = ordered
    .map(
      (o) =>
        `${o.revealOrder}. ${o.positionName?.en ?? o.positionName?.ru ?? `Position ${o.revealOrder}`}: ${
          o.card.name.en ?? o.card.name.ru
        } (${o.orientation})`
    )
    .join('\n');

  const elemCountsSummaryRu = `Огонь: ${englishElementCounts.fire}, Вода: ${englishElementCounts.water}, Воздух: ${englishElementCounts.air}, Земля: ${englishElementCounts.earth}. ${dignityNotes.map((n) => n.ru).join(' ')}`;
  const elemCountsSummaryUk = `Вогонь: ${englishElementCounts.fire}, Вода: ${englishElementCounts.water}, Повітря: ${englishElementCounts.air}, Земля: ${englishElementCounts.earth}. ${dignityNotes.map((n) => n.uk).join(' ')}`;
  const elemCountsSummaryEn = `Fire: ${englishElementCounts.fire}, Water: ${englishElementCounts.water}, Air: ${englishElementCounts.air}, Earth: ${englishElementCounts.earth}. ${dignityNotes.map((n) => n.en ?? n.ru).join(' ')}`;

  const aiSynthesisPrompt: LocalizedText = {
    ru: [
      expansionAnalysisRules.aiSynthesisPromptTemplate.ru,
      `Расклад: ${options.spreadName?.ru ?? 'Расклад'} | Традиция: ${traditionId}`,
      options.question?.trim() ? `Вопрос: ${options.question.trim()}` : '',
      `Стихии: ${elemCountsSummaryRu}`,
      `Доля Старших Арканов (${ratioBandCode}): ${majorArcanaRatioBand.explanation.ru}`,
      `Карты:\n${cardsListRu}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    uk: [
      expansionAnalysisRules.aiSynthesisPromptTemplate.uk,
      `Розклад: ${options.spreadName?.uk ?? 'Розклад'} | Традиція: ${traditionId}`,
      options.question?.trim() ? `Запитання: ${options.question.trim()}` : '',
      `Стихії: ${elemCountsSummaryUk}`,
      `Частка Старших Арканів (${ratioBandCode}): ${majorArcanaRatioBand.explanation.uk}`,
      `Карти:\n${cardsListUk}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    en: [
      'Synthesize the spread as a grounded reflection: connect positions, elemental balance, Major Arcana ratio, and end with clear actionable steps without fatalism.',
      `Spread: ${options.spreadName?.en ?? options.spreadName?.ru ?? 'Spread'} | Tradition: ${traditionId}`,
      options.question?.trim() ? `Question: ${options.question.trim()}` : '',
      `Elements: ${elemCountsSummaryEn}`,
      `Major Arcana Ratio (${ratioBandCode}): ${majorArcanaRatioBand.explanation.en}`,
      `Cards:\n${cardsListEn}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };

  // 7. Build cohesive trilingual summary
  const lastCard = ordered[ordered.length - 1];
  const rawDetailEn =
    lastCard.orientation === 'upright'
      ? lastCard.card.uprightDetails.advice.en
      : lastCard.card.reversedDetails.warning.en;
  const lastInterp = rawDetailEn
    ? undefined
    : await getInterpretation({
        cardId: lastCard.card.id,
        traditionId,
        orientation: lastCard.orientation,
        context: 'advice',
      });

  const resolveClosingEn = (): string => {
    if (rawDetailEn) return rawDetailEn;
    const interpNode = lastInterp?.interpretation;
    if (interpNode) {
      const candidates = [
        lastCard.orientation === 'upright' ? interpNode.advice : interpNode.warning,
        interpNode.contexts.advice,
        interpNode.meaning,
      ];
      for (const candidate of candidates) {
        if (!candidate) continue;
        const resolved = resolveText(candidate, 'en');
        if (!resolved.isFallback && resolved.localeUsed === 'en' && resolved.text.trim()) {
          return resolved.text;
        }
      }
    }
    return buildEditorialEnglishFallback(lastCard.card, lastCard.orientation);
  };
  const closingGuidanceEn = resolveClosingEn();
  const closingGuidance =
    lastCard.orientation === 'upright'
      ? {
          ru: `Ключевой совет финала (${lastCard.card.name.ru}): ${lastCard.card.uprightDetails.advice.ru}`,
          uk: `Ключова порада фіналу (${lastCard.card.name.uk}): ${lastCard.card.uprightDetails.advice.uk}`,
          en: `Closing guidance (${lastCard.card.name.en ?? lastCard.card.name.ru}): ${closingGuidanceEn}`,
        }
      : {
          ru: `Главное предупреждение финала (${lastCard.card.name.ru}): ${lastCard.card.reversedDetails.warning.ru}`,
          uk: `Головне застереження фіналу (${lastCard.card.name.uk}): ${lastCard.card.reversedDetails.warning.uk}`,
          en: `Closing caution (${lastCard.card.name.en ?? lastCard.card.name.ru}): ${closingGuidanceEn}`,
        };

  const comboSentenceRu =
    keyCombinations.length > 0
      ? `Особое сочетание расклада — «${keyCombinations[0].theme.ru}»: ${keyCombinations[0].meaning.ru}`
      : '';
  const comboSentenceUk =
    keyCombinations.length > 0
      ? `Особливе поєднання розкладу — «${keyCombinations[0].theme.uk}»: ${keyCombinations[0].meaning.uk}`
      : '';
  const comboSentenceEn =
    keyCombinations.length > 0
      ? `Key combination: ${keyCombinations[0].theme.en ?? keyCombinations[0].theme.ru}.`
      : '';

  const elementSentenceRu =
    elementInteractions.length > 0
      ? elementInteractions[0].text.ru
      : dominantElement
        ? `В раскладе преобладает стихия ${dominantElement.label.ru}.`
        : '';
  const elementSentenceUk =
    elementInteractions.length > 0
      ? elementInteractions[0].text.uk
      : dominantElement
        ? `У розкладі переважає стихія ${dominantElement.label.uk}.`
        : '';
  const elementSentenceEn = dominantElement
    ? `Dominant element: ${dominantElement.label.en ?? dominantElement.label.ru} (${dominantElement.count}).`
    : '';

  const orientationSentenceRu = orientationInteractions[0]?.text.ru ?? '';
  const orientationSentenceUk = orientationInteractions[0]?.text.uk ?? '';

  const summary: LocalizedText = {
    ru: [
      comboSentenceRu,
      arcanaRule.text.ru,
      elementSentenceRu,
      orientationSentenceRu,
      closingGuidance.ru,
    ]
      .filter(Boolean)
      .join(' '),
    uk: [
      comboSentenceUk,
      arcanaRule.text.uk,
      elementSentenceUk,
      orientationSentenceUk,
      closingGuidance.uk,
    ]
      .filter(Boolean)
      .join(' '),
    en: [
      comboSentenceEn,
      arcanaRule.text.en,
      elementSentenceEn,
      majorArcanaRatioBand.explanation.en,
      closingGuidance.en,
    ]
      .filter(Boolean)
      .join(' '),
  };

  return {
    keyCombinations,
    arcanaRule,
    elementInteractions: elementInteractions.slice(0, 4),
    dominantElement,
    orientationInteractions,
    elementalBalances: {
      counts: englishElementCounts,
      missingElements,
      dignityNotes,
    },
    majorArcanaRatioBand,
    dynamicInsights,
    aiSynthesisPrompt,
    summary,
  };
}
