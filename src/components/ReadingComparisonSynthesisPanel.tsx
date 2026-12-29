import React from 'react';
import type {
  InterpretationConfigSnapshot,
  Locale,
  MatchedCardCombination,
  ReadingSynthesis,
} from '../domain/types';
import { pickLocalized } from '../i18n/translations';
import { ReadingSynthesisPanel } from './ReadingSynthesisPanel';

interface ReadingComparisonSynthesisPanelProps {
  cards: Parameters<typeof ReadingSynthesisPanel>[0]['cards'];
  synthesisSnapshots?: Partial<Record<'arcana_editorial' | 'rws', ReadingSynthesis>>;
  interpretationConfig?: InterpretationConfigSnapshot;
  contextKey?: Parameters<typeof ReadingSynthesisPanel>[0]['contextKey'];
  locale: Locale;
  isHistoricalSnapshot?: boolean;
}

function combinationKey(combo: MatchedCardCombination): string {
  return `${combo.cards[0]}|${combo.cards[1]}|${combo.positionOrders[0]}|${combo.positionOrders[1]}`;
}

function systemConfig(
  config: InterpretationConfigSnapshot | undefined,
  system: 'arcana_editorial' | 'rws'
): InterpretationConfigSnapshot | undefined {
  if (!config) return undefined;
  return {
    ...config,
    interpretationSystemMode: system === 'rws' ? 'rws' : 'arcana',
    baseInterpretationSystem: system,
    enabledAdditionalTraditions: [],
    interpretationDisplayMode: 'primary',
    standaloneTraditionId: undefined,
  };
}

export const ReadingComparisonSynthesisPanel: React.FC<ReadingComparisonSynthesisPanelProps> = ({
  cards,
  synthesisSnapshots,
  interpretationConfig,
  contextKey,
  locale,
  isHistoricalSnapshot = false,
}) => {
  const arcana = synthesisSnapshots?.arcana_editorial;
  const rws = synthesisSnapshots?.rws;
  if (!arcana && !rws) return null;

  const arcanaCombos = arcana?.keyCombinations ?? [];
  const rwsCombos = rws?.keyCombinations ?? [];
  const rwsByKey = new Map(rwsCombos.map((combo) => [combinationKey(combo), combo]));
  const arcanaByKey = new Map(arcanaCombos.map((combo) => [combinationKey(combo), combo]));
  const common = arcanaCombos.flatMap((combo) => {
    const other = rwsByKey.get(combinationKey(combo));
    return other ? [{ arcana: combo, rws: other }] : [];
  });
  const arcanaOnly = arcanaCombos.filter((combo) => !rwsByKey.has(combinationKey(combo)));
  const rwsOnly = rwsCombos.filter((combo) => !arcanaByKey.has(combinationKey(combo)));

  const rwsElements = new Map(
    (rws?.elementInteractions ?? []).map((item) => [
      [...item.elements].sort().join('|'),
      item,
    ])
  );
  const sharedElements = (arcana?.elementInteractions ?? []).flatMap((item) => {
    const other = rwsElements.get([...item.elements].sort().join('|'));
    return other && other.synergy === item.synergy ? [item] : [];
  });

  const copy = {
    title: locale === 'en' ? 'Similarities and differences' : locale === 'uk' ? 'Подібності та відмінності' : 'Сходства и различия',
    similarities: locale === 'en' ? 'Shared patterns' : locale === 'uk' ? 'Спільні закономірності' : 'Общие закономерности',
    differences: locale === 'en' ? 'System-specific patterns' : locale === 'uk' ? 'Відмінності систем' : 'Различия систем',
    none: locale === 'en' ? 'No matching card-pair combinations were found in both systems.' : locale === 'uk' ? 'Спільних комбінацій пар карт у двох системах не знайдено.' : 'Общих комбинаций пар карт в двух системах не найдено.',
    arcanaOnly: locale === 'en' ? 'ARCANA only' : 'Только ARCANA',
    rwsOnly: locale === 'en' ? 'Rider–Waite only' : locale === 'uk' ? 'Лише Райдер—Уейт' : 'Только Райдер—Уэйт',
    sharedElements: locale === 'en' ? 'Shared elemental interactions' : locale === 'uk' ? 'Спільні взаємодії стихій' : 'Общие взаимодействия стихий',
    arcana: 'ARCANA',
    rws: 'Rider–Waite',
  };

  const renderCombo = (combo: MatchedCardCombination, system: string) => (
    <li key={`${system}-${combinationKey(combo)}`} className="rounded-lg border border-[#77718D]/20 bg-[#171923]/55 p-3">
      <p className="text-xs font-semibold text-[#F5F1F5]">
        {pickLocalized(combo.cardNames[0], locale)} + {pickLocalized(combo.cardNames[1], locale)}
      </p>
      <p className="mt-1 text-xs text-[#D2B982]">{pickLocalized(combo.theme, locale)}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{pickLocalized(combo.meaning, locale)}</p>
    </li>
  );

  return (
    <section className="mt-5 space-y-4 rounded-2xl border border-[#D2B982]/30 bg-[#222438] p-5 sm:p-6" data-comparison-analysis="true">
      <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">{copy.title}</h2>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#D2B982]">{copy.similarities}</h3>
        {common.length === 0 && sharedElements.length === 0 ? (
          <p className="text-xs leading-relaxed text-[#C9C5D0]">{copy.none}</p>
        ) : (
          <>
            {common.length > 0 && (
              <ul className="space-y-2">
                {common.map(({ arcana: a, rws: b }) => (
                  <li key={combinationKey(a)} className="rounded-lg border border-[#77718D]/20 bg-[#171923]/55 p-3">
                    <p className="text-xs font-semibold text-[#F5F1F5]">
                      {pickLocalized(a.cardNames[0], locale)} + {pickLocalized(a.cardNames[1], locale)}
                    </p>
                    <p className="mt-1 text-xs text-[#C9C5D0]">{copy.arcana}: {pickLocalized(a.theme, locale)}</p>
                    <p className="mt-1 text-xs text-[#C9C5D0]">{copy.rws}: {pickLocalized(b.theme, locale)}</p>
                  </li>
                ))}
              </ul>
            )}
            {sharedElements.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#C9C5D0]">{copy.sharedElements}</p>
                <ul className="space-y-1">
                  {sharedElements.map((item) => (
                    <li key={item.elements.join('|')} className="text-xs text-[#C9C5D0]">
                      {item.elementsLocalized.map((element) => pickLocalized(element, locale)).join(' + ')} · {item.synergy}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <div className="space-y-3 border-t border-[#77718D]/20 pt-4">
        <h3 className="text-sm font-semibold text-[#D2B982]">{copy.differences}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#F5F1F5]">{copy.arcanaOnly}</p>
            {arcanaOnly.length ? <ul className="space-y-2">{arcanaOnly.map((combo) => renderCombo(combo, 'arcana'))}</ul> : <p className="text-xs text-[#AAA5B8]">—</p>}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#F5F1F5]">{copy.rwsOnly}</p>
            {rwsOnly.length ? <ul className="space-y-2">{rwsOnly.map((combo) => renderCombo(combo, 'rws'))}</ul> : <p className="text-xs text-[#AAA5B8]">—</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 border-t border-[#77718D]/20 pt-4 md:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold text-[#D2B982]">{copy.arcana}</p>
          <ReadingSynthesisPanel
            cards={cards}
            synthesis={arcana}
            interpretationConfig={systemConfig(interpretationConfig, 'arcana_editorial')}
            contextKey={contextKey}
            locale={locale}
            isHistoricalSnapshot={isHistoricalSnapshot}
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-[#D2B982]">{copy.rws}</p>
          <ReadingSynthesisPanel
            cards={cards}
            synthesis={rws}
            interpretationConfig={systemConfig(interpretationConfig, 'rws')}
            contextKey={contextKey}
            locale={locale}
            isHistoricalSnapshot={isHistoricalSnapshot}
          />
        </div>
      </div>
    </section>
  );
};
