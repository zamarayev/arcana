import { CARDS_BY_ID } from '../data/cards';
import {
  ELEMENT_LABELS,
  KEY_COMBINATIONS,
  SYNTHESIS_RULES,
} from '../data/tarotLibrary';
import type {
  DrawnCardRecord,
  ElementInteractionInsight,
  MatchedCardCombination,
  OrientationInteractionInsight,
  ReadingSynthesis,
  TarotCard,
  TarotElement,
} from './types';

interface SynthesisInputItem {
  cardId: string;
  orientation: DrawnCardRecord['orientation'];
  revealOrder: number;
}

interface ResolvedDrawItem {
  card: TarotCard;
  orientation: DrawnCardRecord['orientation'];
  revealOrder: number;
}

export function synthesizeReading(
  drawnCards: SynthesisInputItem[]
): ReadingSynthesis | undefined {
  const ordered: ResolvedDrawItem[] = [...drawnCards]
    .sort((a, b) => a.revealOrder - b.revealOrder)
    .map((item) => {
      const card = CARDS_BY_ID[item.cardId];
      if (!card) return null;
      return {
        card,
        orientation: item.orientation,
        revealOrder: item.revealOrder,
      };
    })
    .filter((entry): entry is ResolvedDrawItem => entry !== null);

  if (ordered.length < 2) {
    return undefined;
  }

  // 1. Match keyCombinations across any pair of drawn cards
  const keyCombinations: MatchedCardCombination[] = [];
  const seenCombos = new Set<string>();

  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      const a = ordered[i];
      const b = ordered[j];
      const matched = KEY_COMBINATIONS.find(
        (combo) =>
          (combo.cards[0] === a.card.id && combo.cards[1] === b.card.id) ||
          (combo.cards[0] === b.card.id && combo.cards[1] === a.card.id)
      );
      if (!matched) continue;
      const comboKey = [...matched.cards].sort().join('+');
      if (seenCombos.has(comboKey)) continue;
      seenCombos.add(comboKey);
      keyCombinations.push({
        cards: matched.cards,
        cardNames: [a.card.name, b.card.name],
        positionOrders: [a.revealOrder, b.revealOrder],
        theme: matched.theme,
        meaning: matched.meaning,
      });
    }
  }

  // 2. Arcana balance rule from synthesisRules.arcana_interactions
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

  const matchedArcanaRule = SYNTHESIS_RULES.arcana_interactions.find(
    (entry) => entry.pair === arcanaKind
  );

  const arcanaRule: ReadingSynthesis['arcanaRule'] = {
    kind: arcanaKind,
    majorCount,
    minorCount,
    text: matchedArcanaRule?.rule ?? { ru: '', uk: '' },
  };

  // 3. Element counts & element_interactions from synthesisRules
  const elementCounts = new Map<TarotElement, number>();
  for (const item of ordered) {
    elementCounts.set(
      item.card.elementKey,
      (elementCounts.get(item.card.elementKey) ?? 0) + 1
    );
  }

  let dominantElement: ReadingSynthesis['dominantElement'];
  let topCount = 0;
  for (const [elKey, count] of elementCounts.entries()) {
    if (count > topCount) {
      topCount = count;
      dominantElement = {
        key: elKey,
        label: ELEMENT_LABELS[elKey],
        count,
      };
    }
  }

  const elementInteractions: ElementInteractionInsight[] = [];
  const seenElementPairs = new Set<string>();

  const registerElementPair = (elA: TarotElement, elB: TarotElement) => {
    if (elA === elB) return;
    const pairKey = [elA, elB].sort().join('+');
    if (seenElementPairs.has(pairKey)) return;
    const rule = SYNTHESIS_RULES.element_interactions.find(
      (entry) =>
        (entry.elements[0] === elA && entry.elements[1] === elB) ||
        (entry.elements[0] === elB && entry.elements[1] === elA)
    );
    if (!rule) return;
    seenElementPairs.add(pairKey);
    elementInteractions.push({
      elements: rule.elements,
      elementsLocalized: [
        ELEMENT_LABELS[rule.elements[0]],
        ELEMENT_LABELS[rule.elements[1]],
      ],
      synergy: rule.synergy,
      text: { ru: rule.ru, uk: rule.uk },
    });
  };

  // Prioritize adjacent card element pairs first, then remaining pairs
  for (let i = 0; i < ordered.length - 1; i += 1) {
    registerElementPair(ordered[i].card.elementKey, ordered[i + 1].card.elementKey);
  }
  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      registerElementPair(ordered[i].card.elementKey, ordered[j].card.elementKey);
    }
  }

  // 4. Orientation transitions from synthesisRules.orientation_interactions
  const orientationInteractions: OrientationInteractionInsight[] = [];
  const seenOrientations = new Set<string>();

  for (let i = 0; i < ordered.length - 1; i += 1) {
    const first = ordered[i];
    const second = ordered[i + 1];
    const pairKey = `${first.orientation} + ${second.orientation}` as keyof typeof SYNTHESIS_RULES.orientation_interactions;
    if (seenOrientations.has(pairKey)) continue;
    const ruleText = SYNTHESIS_RULES.orientation_interactions[pairKey];
    if (!ruleText) continue;
    seenOrientations.add(pairKey);
    orientationInteractions.push({
      pair: pairKey,
      positionOrders: [first.revealOrder, second.revealOrder],
      text: ruleText,
    });
  }

  // 5. Build cohesive bilingual summary
  const lastCard = ordered[ordered.length - 1];
  const closingGuidance =
    lastCard.orientation === 'upright'
      ? {
          ru: `Ключевой совет финала (${lastCard.card.name.ru}): ${lastCard.card.uprightDetails.advice.ru}`,
          uk: `Ключова порада фіналу (${lastCard.card.name.uk}): ${lastCard.card.uprightDetails.advice.uk}`,
        }
      : {
          ru: `Главное предупреждение финала (${lastCard.card.name.ru}): ${lastCard.card.reversedDetails.warning.ru}`,
          uk: `Головне застереження фіналу (${lastCard.card.name.uk}): ${lastCard.card.reversedDetails.warning.uk}`,
        };

  const comboSentenceRu =
    keyCombinations.length > 0
      ? `Особое сочетание расклада — «${keyCombinations[0].theme.ru}»: ${keyCombinations[0].meaning.ru}`
      : '';
  const comboSentenceUk =
    keyCombinations.length > 0
      ? `Особливе поєднання розкладу — «${keyCombinations[0].theme.uk}»: ${keyCombinations[0].meaning.uk}`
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

  const orientationSentenceRu = orientationInteractions[0]?.text.ru ?? '';
  const orientationSentenceUk = orientationInteractions[0]?.text.uk ?? '';

  const summary = {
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
  };

  return {
    keyCombinations,
    arcanaRule,
    elementInteractions: elementInteractions.slice(0, 4),
    dominantElement,
    orientationInteractions,
    summary,
  };
}
