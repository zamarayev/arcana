import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Flame, Layers, Sparkles } from 'lucide-react';
import { createKeyedAsyncCache } from '../data/knowledge/asyncCache';
import { loadSynthesisRulesV4 } from '../data/knowledge/synthesisRules';
import { TRADITIONS_BY_ID } from '../data/knowledge/traditionsAndDecks';
import {
  computeAdditionalTraditionCombinations,
  isSynthesisSupportedForTradition,
  synthesizeReading,
} from '../domain/synthesis';
import type {
  DrawnCardRecord,
  InterpretationConfigSnapshot,
  Locale,
  LocalizedText,
  MatchedCardCombination,
  ReadingSynthesis,
} from '../domain/types';
import type {
  AdditionalTraditionId,
  InterpretationContextKey,
  TraditionId,
} from '../domain/types/knowledge';
import {
  resolveShowAdditionalTraditions,
  sanitizeInterpretationConfig,
} from '../domain/interpretationVisibility';
import { useKeyedAsyncResource } from '../hooks/useAsyncCachedResource';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { useShowAdditionalTraditions } from './InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from './KnowledgeStateNotice';
import { ProvenanceFooter, useShowProvenanceUi } from './ProvenanceFooter';

interface ReadingSynthesisPanelProps {
  cards: DrawnCardRecord[];
  synthesis?: ReadingSynthesis;
  interpretationConfig?: InterpretationConfigSnapshot;
  contextKey?: InterpretationContextKey;
  locale: Locale;
  isHistoricalSnapshot?: boolean;
  showAdditionalTraditions?: boolean;
}

function toLocalizedTraditionName(traditionId: TraditionId): LocalizedText | undefined {
  const trad = TRADITIONS_BY_ID[traditionId];
  if (!trad) return undefined;
  return {
    ru: trad.name.translations.ru?.text ?? trad.name.originalText,
    uk: trad.name.translations.uk?.text ?? trad.name.originalText,
    en: trad.name.translations.en?.text ?? trad.name.originalText,
  };
}

function getTraditionDisplayName(
  traditionId: TraditionId | undefined,
  explicitName: LocalizedText | undefined,
  locale: Locale
): string | undefined {
  if (explicitName) {
    return pickLocalized(explicitName, locale);
  }
  if (!traditionId) return undefined;
  const localized = toLocalizedTraditionName(traditionId);
  return localized ? pickLocalized(localized, locale) : undefined;
}

export const readingSynthesisPanelCache = createKeyedAsyncCache<
  [
    {
      cards: DrawnCardRecord[];
      synthesis?: ReadingSynthesis;
      targetTradition?: TraditionId;
      additionalTraditions?: AdditionalTraditionId[];
      contextKey?: InterpretationContextKey;
    },
  ],
  ReadingSynthesis | null
>(async ({ cards, synthesis, targetTradition, additionalTraditions, contextKey }) => {
  const normalizedAdditionals = additionalTraditions ?? [];

  if (synthesis && synthesis.elementalBalances && synthesis.majorArcanaRatioBand) {
    if (!targetTradition && normalizedAdditionals.length === 0) {
      return synthesis;
    }

    const rules = await loadSynthesisRulesV4();
    const rulesById = new Map(rules.map((rule) => [rule.id, rule]));
    const filteredCombos = (
      targetTradition
        ? synthesis.keyCombinations.filter((combo) => {
            if (!combo.ruleId) return true;
            const rule = rulesById.get(combo.ruleId);
            if (!rule) return true;
            return (
              rule.applicableTraditions === 'all' ||
              rule.applicableTraditions.includes(targetTradition)
            );
          })
        : synthesis.keyCombinations
    ).map((combo) => {
      if (combo.traditionId || !targetTradition) return combo;
      const tradName = toLocalizedTraditionName(targetTradition);
      return {
        ...combo,
        traditionId: targetTradition,
        ...(tradName ? { traditionName: tradName } : {}),
      };
    });

    const excludeRuleIds = new Set(
      filteredCombos.map((c) => c.ruleId).filter((id): id is string => Boolean(id))
    );
    const computedAdditionals =
      normalizedAdditionals.length > 0
        ? await computeAdditionalTraditionCombinations(cards, {
            baseTraditionId: targetTradition,
            additionalTraditions: normalizedAdditionals,
            contextKey,
            excludeRuleIds,
          })
        : [];

    const { additionalCombinations: _ignoredAdditional, ...synthesisWithoutAdditional } = synthesis;
    return {
      ...synthesisWithoutAdditional,
      keyCombinations: filteredCombos,
      ...(computedAdditionals.length > 0 ? { additionalCombinations: computedAdditionals } : {}),
    };
  }

  const computed = await synthesizeReading(cards, {
    ...(targetTradition ? { traditionId: targetTradition } : {}),
    ...(normalizedAdditionals.length > 0 ? { additionalTraditions: normalizedAdditionals } : {}),
    contextKey,
  });
  return computed ?? null;
});

function resolvePanelSynthesisArgs(params: {
  cards: DrawnCardRecord[];
  synthesis?: ReadingSynthesis;
  interpretationConfig?: InterpretationConfigSnapshot;
  contextKey?: InterpretationContextKey;
  preserveHistorical?: boolean;
}) {
  const { cards, synthesis, interpretationConfig, contextKey, preserveHistorical = false } = params;
  const additionalTraditions: AdditionalTraditionId[] =
    interpretationConfig?.interpretationDisplayMode === 'comparison'
      ? interpretationConfig.enabledAdditionalTraditions
      : [];

  const targetTradition: TraditionId | undefined = interpretationConfig
    ? interpretationConfig.interpretationDisplayMode === 'additional_only'
      ? interpretationConfig.standaloneTraditionId
      : interpretationConfig.baseInterpretationSystem
    : undefined;

  const hasSavedFullSynthesis = Boolean(
    synthesis && synthesis.elementalBalances && synthesis.majorArcanaRatioBand
  );

  const isAdditionalOnlyUnsupported =
    !(preserveHistorical && hasSavedFullSynthesis) &&
    interpretationConfig?.interpretationDisplayMode === 'additional_only' &&
    (!interpretationConfig.standaloneTraditionId ||
      !isSynthesisSupportedForTradition(interpretationConfig.standaloneTraditionId));

  const canRenderSavedDirectly =
    hasSavedFullSynthesis &&
    (preserveHistorical || (!targetTradition && additionalTraditions.length === 0));

  const addSig = [...additionalTraditions].sort().join(',');
  let cacheKey: string | null = null;
  if (cards.length >= 2 && !isAdditionalOnlyUnsupported && !canRenderSavedDirectly) {
    if (hasSavedFullSynthesis && synthesis) {
      const comboSig = synthesis.keyCombinations.map((c) => c.ruleId ?? '').join(',');
      cacheKey = `saved::${targetTradition ?? 'none'}::${addSig}::${contextKey ?? 'general'}::${comboSig}`;
    } else {
      const cardsSig = cards
        .map((c) => `${c.cardId}:${c.orientation}:${c.revealOrder}`)
        .join('|');
      cacheKey = `live::${targetTradition ?? 'default'}::${addSig}::${contextKey ?? 'general'}::${cardsSig}`;
    }
  }

  return {
    targetTradition,
    additionalTraditions,
    isAdditionalOnlyUnsupported,
    canRenderSavedDirectly,
    cacheKey,
  };
}

export async function warmReadingSynthesisPanel(params: {
  cards: DrawnCardRecord[];
  synthesis?: ReadingSynthesis;
  interpretationConfig?: InterpretationConfigSnapshot;
  contextKey?: InterpretationContextKey;
  isHistoricalSnapshot?: boolean;
  showAdditionalTraditions?: boolean;
}): Promise<void> {
  const showAdditional = resolveShowAdditionalTraditions({
    showAdditionalTraditions: params.showAdditionalTraditions,
  });
  const preserveHistorical = Boolean(params.isHistoricalSnapshot && params.synthesis);
  const effectiveInterpretationConfig =
    preserveHistorical || !params.interpretationConfig
      ? params.interpretationConfig
      : sanitizeInterpretationConfig(params.interpretationConfig, {
          showAdditionalTraditions: showAdditional,
        });
  const effectiveSynthesis =
    params.synthesis && !preserveHistorical && !showAdditional
      ? {
          ...params.synthesis,
          additionalCombinations: [],
        }
      : params.synthesis;
  const { targetTradition, additionalTraditions, cacheKey } = resolvePanelSynthesisArgs({
    cards: params.cards,
    synthesis: effectiveSynthesis,
    interpretationConfig: effectiveInterpretationConfig,
    contextKey: params.contextKey,
    preserveHistorical,
  });
  if (!cacheKey) return;
  await readingSynthesisPanelCache.load(cacheKey, {
    cards: params.cards,
    synthesis: effectiveSynthesis,
    targetTradition,
    additionalTraditions,
    contextKey: params.contextKey,
  });
}

export const ReadingSynthesisPanel: React.FC<ReadingSynthesisPanelProps> = ({
  cards,
  synthesis,
  interpretationConfig,
  contextKey,
  locale,
  isHistoricalSnapshot = false,
  showAdditionalTraditions: showAdditionalProp,
}) => {
  const t = UI_COPY[locale];
  const showProvenance = useShowProvenanceUi();
  const showAdditionalTraditions = useShowAdditionalTraditions(showAdditionalProp);
  const [promptOpen, setPromptOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const preserveHistorical = Boolean(isHistoricalSnapshot && synthesis);

  const effectiveInterpretationConfig = useMemo(
    () =>
      preserveHistorical || !interpretationConfig
        ? interpretationConfig
        : sanitizeInterpretationConfig(interpretationConfig, { showAdditionalTraditions }),
    [interpretationConfig, preserveHistorical, showAdditionalTraditions]
  );

  const effectiveSynthesis = useMemo(
    () =>
      synthesis && !preserveHistorical && !showAdditionalTraditions
        ? {
            ...synthesis,
            additionalCombinations: [],
          }
        : synthesis,
    [preserveHistorical, showAdditionalTraditions, synthesis]
  );

  const {
    targetTradition,
    additionalTraditions,
    isAdditionalOnlyUnsupported,
    canRenderSavedDirectly,
    cacheKey,
  } = useMemo(
    () =>
      resolvePanelSynthesisArgs({
        cards,
        synthesis: effectiveSynthesis,
        interpretationConfig: effectiveInterpretationConfig,
        contextKey,
        preserveHistorical,
      }),
    [cards, effectiveSynthesis, effectiveInterpretationConfig, contextKey, preserveHistorical]
  );

  const synthesisState = useKeyedAsyncResource(readingSynthesisPanelCache, cacheKey, [
    {
      cards,
      synthesis: effectiveSynthesis,
      targetTradition,
      additionalTraditions,
      contextKey,
    },
  ]);

  if (cards.length < 2) {
    return null;
  }

  if (isAdditionalOnlyUnsupported) {
    return (
      <section className="rounded-2xl border border-[#77718D]/25 bg-[#171923]/75 p-5 sm:p-6">
        <p className="font-display text-xl font-semibold text-[#F5F1F5]">
          {!effectiveInterpretationConfig?.standaloneTraditionId
            ? t.interpretationSystem.standaloneNoSelection
            : t.interpretationSystem.synthesisUnsupportedTitle}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#C9C5D0]">
          {t.interpretationSystem.synthesisUnsupportedBody}
        </p>
      </section>
    );
  }

  if (cacheKey && synthesisState.status === 'loading') {
    return <KnowledgeLoadingNotice locale={locale} />;
  }

  if (cacheKey && synthesisState.status === 'error') {
    return <KnowledgeErrorNotice locale={locale} onRetry={synthesisState.retry} />;
  }

  const data = canRenderSavedDirectly ? effectiveSynthesis : synthesisState.data ?? undefined;
  if (!data) {
    return null;
  }

  const additionalCombos = data.additionalCombinations ?? [];
  const activeTraditionDef = targetTradition ? TRADITIONS_BY_ID[targetTradition] : undefined;
  const activeTraditionName = getTraditionDisplayName(targetTradition, undefined, locale);
  const isStandaloneAdditionalTarget = activeTraditionDef?.role === 'additional';
  const showTraditionOnBaseCombos =
    isStandaloneAdditionalTarget ||
    (effectiveInterpretationConfig?.interpretationDisplayMode === 'comparison' &&
      additionalCombos.length > 0);

  const getSynergyBadge = (synergy: 'high' | 'tension' | 'moderate') => {
    if (synergy === 'high') {
      return {
        label: t.spreads.synergyHigh,
        className: 'border-[#D2B982]/50 bg-[#D2B982]/15 text-[#D2B982]',
      };
    }
    if (synergy === 'tension') {
      return {
        label: t.spreads.synergyTension,
        className: 'border-[#B8A6A0]/50 bg-[#B8A6A0]/15 text-[#B8A6A0]',
      };
    }
    return {
      label: t.spreads.synergyModerate,
      className: 'border-[#77718D]/45 bg-[#303044] text-[#C9C5D0]',
    };
  };

  const handleCopyPrompt = async () => {
    const promptText = pickLocalized(data.aiSynthesisPrompt, locale);
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Clipboard might be restricted in sandboxed iframe; ignore gracefully
    }
  };

  const renderCombinationCard = (
    combo: MatchedCardCombination,
    options: { keyPrefix: string; showTraditionBadge: boolean }
  ) => {
    const interactionLabel = combo.interactionType
      ? t.spreads.interactionTypes[combo.interactionType]
      : undefined;
    const comboTraditionId = combo.traditionId ?? targetTradition;
    const comboTraditionName = getTraditionDisplayName(
      comboTraditionId,
      combo.traditionName,
      locale
    );
    const shouldShowBadge =
      Boolean(comboTraditionName) &&
      (options.showTraditionBadge ||
        (comboTraditionId ? TRADITIONS_BY_ID[comboTraditionId]?.role === 'additional' : false));
    const preferredSourceIds = comboTraditionId
      ? TRADITIONS_BY_ID[comboTraditionId]?.sourceRefs ?? []
      : [];

    return (
      <div
        key={`${options.keyPrefix}-${combo.ruleId ?? ''}-${combo.cards[0]}-${combo.cards[1]}-${combo.positionOrders.join('-')}`}
        className="rounded-xl border border-[#D2B982]/30 bg-[#303044]/65 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-semibold text-[#F5F1F5]">
            {pickLocalized(combo.theme, locale)}
          </p>
          <span className="text-xs text-[#D2B982] tabular-nums">
            {combo.positionOrders[0]}. {pickLocalized(combo.cardNames[0], locale)} +{' '}
            {combo.positionOrders[1]}. {pickLocalized(combo.cardNames[1], locale)}
          </span>
        </div>
        {shouldShowBadge && comboTraditionName && (
          <p
            data-testid="combination-tradition-label"
            className="mt-1 text-[11px] font-semibold text-[#D2B982]"
          >
            {t.spreads.traditionBadgePrefix}: {comboTraditionName}
          </p>
        )}
        {!showProvenance && interactionLabel && (
          <p className="mt-0.5 text-[11px] text-[#AAA5B8]">{interactionLabel}</p>
        )}
        <ProvenanceFooter
          locale={locale}
          provenance={combo.provenance}
          prefixLabel={interactionLabel}
          sourceOrderRefIds={preferredSourceIds}
          className="mt-1"
        />
        <p className="mt-1.5 text-sm leading-relaxed text-[#C9C5D0]">
          {pickLocalized(combo.meaning, locale)}
        </p>
      </div>
    );
  };

  return (
    <section className="space-y-5 rounded-2xl border border-[#D2B982]/30 bg-[#171923]/80 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D2B982]/35 bg-[#D2B982]/10 text-[#D2B982]">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
            {t.spreads.synthesisTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#C9C5D0]">{t.spreads.synthesisSubtitle}</p>
          {isStandaloneAdditionalTarget && activeTraditionName && (
            <p
              data-testid="active-tradition-synthesis-label"
              className="mt-1 text-xs font-semibold text-[#D2B982]"
            >
              {t.spreads.activeTraditionSynthesisLabel}: {activeTraditionName}
            </p>
          )}
        </div>
      </div>

      {/* Overall Summary */}
      <div className="rounded-xl border border-[#D2B982]/25 bg-[#222438]/90 p-4">
        <p className="text-xs font-semibold text-[#D2B982]">{t.spreads.synthesisSummaryTitle}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-[#F5F1F5]">
          {pickLocalized(data.summary, locale)}
        </p>
      </div>

      {/* Key Combinations */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
          {t.spreads.keyCombinationsTitle}
        </h3>
        {data.keyCombinations.length > 0 ? (
          <div className="space-y-2.5">
            {data.keyCombinations.map((combo) =>
              renderCombinationCard(combo, {
                keyPrefix: `base-${combo.traditionId ?? targetTradition ?? 'primary'}`,
                showTraditionBadge: showTraditionOnBaseCombos,
              })
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-[#77718D]/20 bg-[#222438]/60 p-3.5 text-xs leading-relaxed text-[#C9C5D0]">
            {additionalCombos.length > 0
              ? t.spreads.noBaseKeyCombinations
              : t.spreads.noKeyCombinations}
          </p>
        )}

        {additionalCombos.length > 0 && (
          <div
            data-testid="additional-combinations-section"
            className="space-y-2.5 border-t border-[#77718D]/20 pt-3"
          >
            <h4 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
              {t.spreads.additionalCombinationsTitle}
            </h4>
            <div className="space-y-2.5">
              {additionalCombos.map((combo) =>
                renderCombinationCard(combo, {
                  keyPrefix: `add-${combo.traditionId ?? 'trad'}`,
                  showTraditionBadge: true,
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Arcana balance, Major ratio & Elements */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-[#77718D]/25 bg-[#222438]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D2B982]">
            <Layers className="h-3.5 w-3.5" />
            <span>{t.spreads.arcanaLevelTitle}</span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-[#C9C5D0] tabular-nums">
            <span>
              {t.spreads.arcanaMajorCount}:{' '}
              <strong className="text-[#F5F1F5]">{data.arcanaRule.majorCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.spreads.arcanaMinorCount}:{' '}
              <strong className="text-[#F5F1F5]">{data.arcanaRule.minorCount}</strong>
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#F5F1F5]">
            {pickLocalized(data.arcanaRule.text, locale)}
          </p>
          {data.majorArcanaRatioBand && (
            <div className="rounded-lg border border-[#D2B982]/20 bg-[#171923]/65 p-3">
              <p className="text-[11px] font-semibold text-[#D2B982]">
                {t.spreads.majorRatioTitle} ({data.majorArcanaRatioBand.band})
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                {pickLocalized(data.majorArcanaRatioBand.explanation, locale)}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[#77718D]/25 bg-[#222438]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D2B982]">
            <Flame className="h-3.5 w-3.5" />
            <span>{t.spreads.elementsTitle}</span>
          </div>
          {data.dominantElement && (
            <p className="text-xs text-[#C9C5D0] tabular-nums">
              {t.spreads.dominantElementLabel}:{' '}
              <strong className="text-[#F5F1F5]">
                {pickLocalized(data.dominantElement.label, locale)} ({data.dominantElement.count})
              </strong>
            </p>
          )}
          {data.elementalBalances && data.elementalBalances.dignityNotes.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3">
              <p className="text-[11px] font-semibold text-[#D2B982]">
                {t.spreads.elementalBalanceTitle}
              </p>
              {data.elementalBalances.dignityNotes.map((note, idx) => (
                <p key={idx} className="text-xs leading-relaxed text-[#C9C5D0]">
                  {pickLocalized(note, locale)}
                </p>
              ))}
            </div>
          )}
          {data.elementInteractions.length > 0 && (
            <div className="space-y-2.5">
              {data.elementInteractions.map((el) => {
                const badge = getSynergyBadge(el.synergy);
                return (
                  <div
                    key={`${el.elements[0]}-${el.elements[1]}`}
                    className="rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5F1F5]">
                        {pickLocalized(el.elementsLocalized[0], locale)} +{' '}
                        {pickLocalized(el.elementsLocalized[1], locale)}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                      {pickLocalized(el.text, locale)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic AST Insights */}
      {data.dynamicInsights && data.dynamicInsights.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
            {t.spreads.dynamicInsightsTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {data.dynamicInsights.map((insight) => (
              <div
                key={insight.ruleId}
                className="rounded-xl border border-[#77718D]/25 bg-[#222438]/75 p-3.5"
              >
                <p className="text-xs font-semibold text-[#F5F1F5]">
                  {pickLocalized(insight.theme, locale)}
                </p>
                {insight.interactionType && (
                  <p className="mt-0.5 text-[11px] text-[#AAA5B8]">
                    {(t.spreads.interactionTypes as Record<string, string>)[insight.interactionType] ??
                      insight.interactionType}
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                  {pickLocalized(insight.explanation, locale)}
                </p>
                <p className="mt-1.5 text-[11px] text-[#D2B982]">
                  {pickLocalized(insight.advice, locale)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orientation dynamics */}
      {data.orientationInteractions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
            {t.spreads.orientationsTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {data.orientationInteractions.map((ori) => (
              <div
                key={`${ori.pair}-${ori.positionOrders.join('-')}`}
                className="rounded-xl border border-[#77718D]/20 bg-[#222438]/65 p-3.5"
              >
                <p className="text-[11px] font-medium text-[#D2B982] tabular-nums">
                  {ori.positionOrders[0]} → {ori.positionOrders[1]}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                  {pickLocalized(ori.text, locale)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Structured Prompt Template Disclosure */}
      {data.aiSynthesisPrompt && (
        <div className="rounded-xl border border-[#77718D]/20 bg-[#222438]/55">
          <button
            type="button"
            onClick={() => setPromptOpen((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
          >
            <span>{t.spreads.aiPromptTitle}</span>
            {promptOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {promptOpen && (
            <div className="space-y-3 border-t border-[#77718D]/20 p-4">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#C9C5D0]">
                {pickLocalized(data.aiSynthesisPrompt, locale)}
              </pre>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D2B982]/40 bg-[#171923] px-3.5 py-2 text-xs font-medium text-[#D2B982] hover:bg-[#D2B982]/10 sm:min-h-[38px] sm:px-3 sm:py-1.5"
              >
                {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedPrompt ? t.spreads.aiPromptCopied : t.spreads.aiPromptCopy}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
