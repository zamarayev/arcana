import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, RotateCcw, Search } from 'lucide-react';
import {
  getCard,
  getClaimsAndSources,
  getCorrespondences,
  getCourtRankProfile,
  getDeck,
  getInterpretation,
  getMajorEsotericLayer,
  getNumerologyProfilesForCard,
  getPsychologyProfile,
  getSymbolism,
  getTradition,
  getTraditions,
  resolveText,
} from '../adapters/knowledgeAdapter';
import { ALL_CARDS } from '../data/cards';
import type {
  ArcanaType,
  InterpretationConfigSnapshot,
  Locale,
  TarotCard,
  TarotSuit,
} from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  Correspondence,
  InterpretationDisplayMode,
  TraditionId,
} from '../domain/types/knowledge';
import { buildEditorialEnglishFallback } from '../domain/deck';
import { useSwipeBack } from '../hooks/useSwipeBack';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import { TarotCardArt } from '../components/TarotCardArt';
import {
  loadEncyclopediaReviewConfig,
  saveEncyclopediaReviewConfig,
  selectEncyclopediaStandaloneTradition,
  toggleEncyclopediaAdditionalTradition,
} from '../infrastructure/encyclopediaReview';

interface EncyclopediaViewProps {
  locale: Locale;
  onBack: () => void;
}

function formatCorrespondenceLine(corr: Correspondence): string {
  switch (corr.kind) {
    case 'hebrew_letter':
      return `${corr.letterName} (${corr.hebrewChar})${corr.gematria ? ` · ${corr.gematria}` : ''}`;
    case 'tree_of_life_path':
      return `${corr.label} (${corr.fromSephirah} — ${corr.toSephirah})`;
    case 'sephirah':
      return `Sephirah ${corr.sephirahNumber}: ${corr.sephirahName}`;
    case 'astrological_decan':
      return `${corr.sign} (${corr.decanIndex} decan, ${corr.degreeRange}) · ${corr.rulerPlanet}`;
    case 'planetary':
      return corr.planet;
    case 'zodiac':
      return corr.sign;
    case 'elemental':
      return corr.element;
    case 'numerological':
      return `${corr.numberValue} → ${corr.reductionValue}`;
  }
}

function resolveStrictLocaleText(
  value: Parameters<typeof resolveText>[0],
  locale: Locale
): string {
  const res = resolveText(value, locale);
  if (locale === 'en' && (res.isFallback || res.localeUsed !== 'en')) {
    return '';
  }
  return res.text;
}

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  locale,
  onBack,
}) => {
  const t = UI_COPY[locale];
  const copy = t.interpretationSystem;
  const traditions = useMemo(() => getTraditions(), []);
  const additionalCatalog = useMemo(
    () => traditions.filter((tr) => tr.role === 'additional'),
    [traditions]
  );

  const [localConfig, setLocalConfig] = useState<InterpretationConfigSnapshot>(() =>
    loadEncyclopediaReviewConfig()
  );
  const [additionalsPickerOpen, setAdditionalsPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [arcanaFilter, setArcanaFilter] = useState<'all' | ArcanaType>('all');
  const [suitFilter, setSuitFilter] = useState<'all' | TarotSuit>('all');
  const [selectedCard, setSelectedCard] = useState<TarotCard | null>(null);
  const [sphereOrientation, setSphereOrientation] = useState<'upright' | 'reversed'>('upright');
  const [psychologyOpen, setPsychologyOpen] = useState(false);
  const [symbolismOpen, setSymbolismOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [openingState, setOpeningState] = useState<{ cardId: string; burst: number } | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const catalogScrollRef = useRef(0);
  const hadSelectedCardRef = useRef(false);
  const reviewPanelRef = useRef<HTMLDivElement | null>(null);

  const updateConfig = useCallback((next: InterpretationConfigSnapshot) => {
    const saved = saveEncyclopediaReviewConfig(next);
    setLocalConfig(saved);
  }, []);

  const handleOpenAdditionalSelector = useCallback(() => {
    setAdditionalsPickerOpen(true);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        reviewPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const closeCardDetail = useCallback(() => {
    setSelectedCard(null);
  }, []);

  const detailSwipe = useSwipeBack({
    enabled: Boolean(selectedCard),
    onBack: closeCardDetail,
    resetKey: selectedCard?.id ?? null,
  });

  const catalogSwipe = useSwipeBack({
    enabled: !selectedCard,
    onBack,
    resetKey: 'catalog',
  });

  const handleOpenCardWithWave = (card: TarotCard) => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }

    catalogScrollRef.current = window.scrollY;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setOpeningState(null);
      setSphereOrientation('upright');
      setPsychologyOpen(false);
      setSymbolismOpen(false);
      setSourcesOpen(false);
      setSelectedCard(card);
      return;
    }

    setOpeningState((prev) => ({
      cardId: card.id,
      burst: (prev?.burst ?? 0) + 1,
    }));

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setOpeningState(null);
      setSphereOrientation('upright');
      setPsychologyOpen(false);
      setSymbolismOpen(false);
      setSourcesOpen(false);
      setSelectedCard(card);
    }, 620);
  };

  useLayoutEffect(() => {
    if (!selectedCard) {
      if (!hadSelectedCardRef.current) return;
      hadSelectedCardRef.current = false;
      const savedTop = catalogScrollRef.current;
      const restoreScroll = () => {
        window.scrollTo({ top: savedTop, left: 0, behavior: 'auto' });
      };
      restoreScroll();
      const rafId = window.requestAnimationFrame(restoreScroll);
      return () => window.cancelAnimationFrame(rafId);
    }

    hadSelectedCardRef.current = true;
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      if (detailSwipe.containerRef.current) {
        detailSwipe.containerRef.current.scrollTop = 0;
        let parent = detailSwipe.containerRef.current.parentElement;
        while (parent) {
          if (parent.scrollTop > 0) {
            parent.scrollTop = 0;
          }
          parent = parent.parentElement;
        }
      }
    };

    resetScroll();
    const rafId = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedCard, detailSwipe.containerRef]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_CARDS.filter((card) => {
      if (arcanaFilter !== 'all' && card.arcanaType !== arcanaFilter) return false;
      if (suitFilter !== 'all' && card.suit !== suitFilter) return false;
      if (!q) return true;
      const cardKeywords = card.keywords[locale] ?? card.keywords.ru;
      const cardRevKeywords = card.reversedKeywords[locale] ?? card.reversedKeywords.ru;
      return (
        pickLocalized(card.name, locale).toLowerCase().includes(q) ||
        cardKeywords.some((k) => k.toLowerCase().includes(q)) ||
        cardRevKeywords.some((k) => k.toLowerCase().includes(q)) ||
        pickLocalized(card.shortSummary, locale).toLowerCase().includes(q) ||
        pickLocalized(card.symbolism, locale).toLowerCase().includes(q) ||
        pickLocalized(card.element, locale).toLowerCase().includes(q) ||
        Boolean(card.astrology && pickLocalized(card.astrology, locale).toLowerCase().includes(q))
      );
    });
  }, [search, arcanaFilter, suitFilter, locale]);

  if (selectedCard) {
    const isAdditionalOnly = localConfig.interpretationDisplayMode === 'additional_only';
    const focusedTraditionId: TraditionId | undefined = isAdditionalOnly
      ? localConfig.standaloneTraditionId
      : localConfig.baseInterpretationSystem;

    const uprightRes = focusedTraditionId
      ? getInterpretation({
          cardId: selectedCard.id,
          traditionId: focusedTraditionId,
          orientation: 'upright',
          context: 'general',
        })
      : undefined;
    const reversedRes = focusedTraditionId
      ? getInterpretation({
          cardId: selectedCard.id,
          traditionId: focusedTraditionId,
          orientation: 'reversed',
          context: 'general',
        })
      : undefined;

    const activeTraditionObj = focusedTraditionId ? getTradition(focusedTraditionId) : undefined;
    const supportsReversed = activeTraditionObj ? activeTraditionObj.supportsReversed : false;
    const effectiveSphereOrientation = supportsReversed ? sphereOrientation : 'upright';

    const activeDeckId =
      focusedTraditionId === 'rws' || focusedTraditionId === 'arcana_editorial'
        ? (getCard(selectedCard.id)?.defaultDeckId ?? 'deck_arcana_rws')
        : undefined;

    const symbolismList = focusedTraditionId
      ? getSymbolism(selectedCard.id, activeDeckId, {
          traditionId: focusedTraditionId,
          includeGeneral: focusedTraditionId === 'arcana_editorial',
        })
      : [];

    const psychologyTraditionId: TraditionId | undefined =
      focusedTraditionId === 'arcana_editorial' || focusedTraditionId === 'jungian_lens'
        ? focusedTraditionId
        : undefined;
    const psychology = psychologyTraditionId
      ? getPsychologyProfile(selectedCard.id, psychologyTraditionId)
      : undefined;

    const corrTraditionsToLoad: TraditionId[] = [];
    if (focusedTraditionId) corrTraditionsToLoad.push(focusedTraditionId);
    if (localConfig.interpretationDisplayMode === 'comparison') {
      for (const addId of localConfig.enabledAdditionalTraditions) {
        if (!corrTraditionsToLoad.includes(addId)) corrTraditionsToLoad.push(addId);
      }
    }
    const correspondences = corrTraditionsToLoad.flatMap((tid) =>
      getCorrespondences(selectedCard.id, tid)
    );

    const showEditorialLayers = focusedTraditionId === 'arcana_editorial';
    const numerologyList = showEditorialLayers
      ? getNumerologyProfilesForCard(selectedCard.id)
      : [];
    const courtProfile = showEditorialLayers ? getCourtRankProfile(selectedCard.id) : undefined;
    const majorEsoteric = showEditorialLayers
      ? getMajorEsotericLayer(selectedCard.id)
      : undefined;

    const claimRefIds = new Set<string>();
    uprightRes?.interpretation?.claimRefs.forEach((c) => claimRefIds.add(c));
    reversedRes?.interpretation?.claimRefs.forEach((c) => claimRefIds.add(c));
    symbolismList.forEach((s) => s.claimRefs.forEach((c) => claimRefIds.add(c)));
    psychology?.claimRefs.forEach((c) => claimRefIds.add(c));
    correspondences.forEach((corr) => corr.claimRefs.forEach((c) => claimRefIds.add(c)));
    numerologyList.forEach((n) => n.claimRefs.forEach((c) => claimRefIds.add(c)));
    courtProfile?.claimRefs.forEach((c) => claimRefIds.add(c));
    const provenance = getClaimsAndSources(Array.from(claimRefIds));

    const useNativeEditorial = focusedTraditionId === 'arcana_editorial' && locale !== 'en';
    const cardKeywords = selectedCard.keywords[locale] ?? selectedCard.keywords.ru;
    const activeV4Interp =
      effectiveSphereOrientation === 'upright'
        ? uprightRes?.interpretation
        : reversedRes?.interpretation;
    const hasExplicitSpheres =
      useNativeEditorial ||
      (locale !== 'en' &&
        Boolean(
          activeV4Interp?.contexts?.love ||
            activeV4Interp?.contexts?.career ||
            activeV4Interp?.contexts?.finance
        )) ||
      Boolean(
        resolveStrictLocaleText(activeV4Interp?.contexts?.love, locale) ||
          resolveStrictLocaleText(activeV4Interp?.contexts?.career, locale) ||
          resolveStrictLocaleText(activeV4Interp?.contexts?.finance, locale)
      );

    return (
      <div
        ref={detailSwipe.containerRef}
        key={selectedCard.id}
        {...detailSwipe.containerProps}
        className="animate-view-up mx-auto max-w-3xl touch-pan-y"
      >
        <div style={detailSwipe.dragStyle} className="space-y-6">
        <button
          type="button"
          onClick={closeCardDetail}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.encyclopedia.title}</span>
        </button>

        <div className="space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-4 sm:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <TarotCardArt card={selectedCard} locale={locale} size="xl" className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-3">
              <p className="text-xs text-[#D2B982]">
                {selectedCard.arcanaType === 'major'
                  ? `${t.encyclopedia.majorArcana} · ${selectedCard.romanNumeral}`
                  : `${t.encyclopedia.minorArcana} · ${
                      selectedCard.suit ? t.encyclopedia.suits[selectedCard.suit] : ''
                    }`}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#F5F1F5]">
                {pickLocalized(selectedCard.name, locale)}
              </h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#C9C5D0]">
                <span>
                  <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.element}: </span>
                  {pickLocalized(selectedCard.element, locale)}
                </span>
                {selectedCard.astrology && (
                  <span>
                    <span className="font-semibold text-[#F5F1F5]">
                      {t.encyclopedia.astrology}:{' '}
                    </span>
                    {pickLocalized(selectedCard.astrology, locale)}
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[#C9C5D0]">
                {locale === 'en' && !selectedCard.shortSummary.en
                  ? buildEditorialEnglishFallback(selectedCard, 'upright')
                  : pickLocalized(selectedCard.shortSummary, locale)}
              </p>
              <div className="pt-1 text-xs text-[#C9C5D0]">
                <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.keywords}: </span>
                {cardKeywords.join(' · ')}
              </div>

              {/* Independent Review & Comparison Controls (isolated from Profile settings) */}
              <div
                ref={reviewPanelRef}
                data-no-swipe="true"
                className="space-y-2.5 rounded-xl border border-[#77718D]/25 bg-[#171923]/65 p-3"
              >
                <div className="space-y-0.5">
                  <p className="text-[11px] font-semibold text-[#D2B982]">
                    {t.encyclopedia.reviewModeBadge}
                  </p>
                  <p className="text-[11px] leading-snug text-[#AAA5B8]">
                    {t.encyclopedia.reviewModeSubnote}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'primary', label: copy.modePrimaryLabel },
                      { id: 'comparison', label: copy.modeComparisonLabel },
                      { id: 'additional_only', label: copy.modeAdditionalOnlyLabel },
                    ] as Array<{ id: InterpretationDisplayMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateConfig({
                          ...localConfig,
                          interpretationDisplayMode: m.id,
                          standaloneTraditionId:
                            localConfig.standaloneTraditionId ??
                            localConfig.enabledAdditionalTraditions[0],
                        })
                      }
                      className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        localConfig.interpretationDisplayMode === m.id
                          ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                          : 'border-[#77718D]/30 bg-[#222438] text-[#C9C5D0] hover:text-[#F5F1F5]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {!isAdditionalOnly ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-[#AAA5B8]">{copy.baseSystemTitle}:</span>
                        {(['arcana_editorial', 'rws'] as BaseInterpretationSystem[]).map((baseId) => {
                          const tr = getTradition(baseId);
                          const isActive = localConfig.baseInterpretationSystem === baseId;
                          return (
                            <button
                              key={baseId}
                              type="button"
                              onClick={() =>
                                updateConfig({
                                  ...localConfig,
                                  baseInterpretationSystem: baseId,
                                })
                              }
                              className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                isActive
                                  ? 'border-[#D2B982]/70 bg-[#D2B982]/15 text-[#D2B982]'
                                  : 'border-[#77718D]/25 bg-[#222438]/70 text-[#C9C5D0] hover:text-[#F5F1F5]'
                              }`}
                            >
                              {tr ? resolveText(tr.name, locale).text : baseId}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setAdditionalsPickerOpen((prev) => !prev)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#77718D]/30 bg-[#222438]/80 px-2.5 py-1 text-[11px] font-medium text-[#D2B982] hover:border-[#D2B982]/60"
                      >
                        <span>
                          {t.encyclopedia.additionalTraditionsToggle} (
                          {localConfig.enabledAdditionalTraditions.length})
                        </span>
                        {additionalsPickerOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {additionalsPickerOpen && (
                      <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-[#77718D]/20 bg-[#222438]/60 p-2.5 sm:grid-cols-2">
                        {additionalCatalog.map((tr) => {
                          const addId = tr.id as AdditionalTraditionId;
                          const checked = localConfig.enabledAdditionalTraditions.includes(addId);
                          return (
                            <label
                              key={tr.id}
                              className={`flex min-h-[34px] cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
                                checked
                                  ? 'border-[#D2B982]/60 bg-[#D2B982]/12 text-[#F5F1F5]'
                                  : 'border-[#77718D]/20 bg-[#171923]/60 text-[#C9C5D0] hover:text-[#F5F1F5]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  updateConfig(
                                    toggleEncyclopediaAdditionalTradition(localConfig, addId)
                                  )
                                }
                                className="h-3.5 w-3.5 shrink-0 accent-[#D2B982]"
                              />
                              <span className="truncate">{resolveText(tr.name, locale).text}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label={copy.standalonePickerLabel}
                      value={localConfig.standaloneTraditionId ?? ''}
                      onChange={(e) => {
                        const nextStandalone = (e.target.value || undefined) as
                          | AdditionalTraditionId
                          | undefined;
                        updateConfig(
                          selectEncyclopediaStandaloneTradition(localConfig, nextStandalone)
                        );
                      }}
                      className="min-w-[180px] flex-1 rounded-lg border border-[#77718D]/35 bg-[#222438] px-3 py-1.5 text-xs text-[#F5F1F5] focus:border-[#D2B982] focus:outline-none"
                    >
                      <option value="">{copy.standalonePickerLabel}</option>
                      {additionalCatalog.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {resolveText(tr.name, locale).text}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig({
                          ...localConfig,
                          interpretationDisplayMode: 'primary',
                        })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#D2B982]/45 bg-[#222438] px-2.5 py-1 text-[11px] font-medium text-[#D2B982] hover:bg-[#D2B982] hover:text-[#171923]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{copy.returnToPrimaryCta}</span>
                    </button>
                  </div>
                )}

                {activeTraditionObj && (
                  <p className="text-[11px] leading-relaxed text-[#AAA5B8]">
                    {resolveText(activeTraditionObj.distinguishingNotes, locale).text}
                  </p>
                )}
              </div>
            </div>
          </div>

          {focusedTraditionId && !supportsReversed && (
            <div className="rounded-xl border border-[#D2B982]/30 bg-[#171923]/65 px-4 py-3 text-xs text-[#D2B982]">
              {t.encyclopedia.reversalUnsupportedBanner}
            </div>
          )}

          {/* Upright & Reversed via CardInterpretationBlocks */}
          <div className="space-y-5 border-t border-[#77718D]/20 pt-5">
            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-semibold text-[#D2B982]">
                {t.common.upright}
              </h2>
              <CardInterpretationBlocks
                locale={locale}
                config={localConfig}
                orientation="upright"
                card={selectedCard}
                cardId={selectedCard.id}
                onUpdateConfig={updateConfig}
                onOpenAdditionalSelector={handleOpenAdditionalSelector}
              />
            </div>

            {(!isAdditionalOnly || !focusedTraditionId || supportsReversed) && (
              <div className="space-y-2.5 border-t border-[#77718D]/15 pt-4">
                <h2 className="font-display text-xl font-semibold text-[#B8A6A0]">
                  {t.common.reversed}
                </h2>
                <CardInterpretationBlocks
                  locale={locale}
                  config={localConfig}
                  orientation="reversed"
                  card={selectedCard}
                  cardId={selectedCard.id}
                />
              </div>
            )}
          </div>

          {/* Major Arcana Deep Esoteric Block */}
          {majorEsoteric && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.majorEsotericTitle}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                  <span className="font-semibold text-[#D2B982]">{t.encyclopedia.hebrewLetter}: </span>
                  <span className="text-[#F5F1F5]">{majorEsoteric.hebrewLetter}</span>
                </div>
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                  <span className="font-semibold text-[#D2B982]">{t.encyclopedia.treeOfLifePath}: </span>
                  <span className="text-[#F5F1F5]">{majorEsoteric.treeOfLifePath}</span>
                </div>
                {locale !== 'en' && (
                  <>
                    <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                      <p className="font-semibold text-[#D2B982]">{t.encyclopedia.jungianArchetype}</p>
                      <p className="mt-1 text-sm text-[#F5F1F5]">
                        {pickLocalized(majorEsoteric.jungianArchetype, locale)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                      <p className="font-semibold text-[#B8A6A0]">{t.encyclopedia.shadowAspect}</p>
                      <p className="mt-1 text-sm text-[#F5F1F5]">
                        {pickLocalized(majorEsoteric.shadowAspect, locale)}
                      </p>
                    </div>
                  </>
                )}
              </div>
              {locale !== 'en' && (
                <div className="rounded-xl border border-[#77718D]/20 bg-[#303044]/40 px-4 py-3 text-xs text-[#C9C5D0]">
                  <span className="font-semibold text-[#D2B982]">{t.encyclopedia.timingLabel}: </span>
                  {pickLocalized(majorEsoteric.timing, locale)}
                </div>
              )}
            </div>
          )}

          {/* Minor Numerology (1-10) & Major reduction */}
          {numerologyList.length > 0 && locale !== 'en' && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.minorNumerologyTitle}
              </h2>
              <div className="space-y-2.5">
                {numerologyList.map((numProf) => (
                  <div
                    key={numProf.id}
                    className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-4 text-xs"
                  >
                    <p className="font-semibold text-[#D2B982]">
                      {resolveText(numProf.archetype, locale).text}
                      {numProf.reduction ? ` (${numProf.reduction.formula})` : ''}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#C9C5D0]">
                      {resolveText(numProf.meaning, locale).text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Court Matrix (Page / Knight / Queen / King) */}
          {courtProfile && locale !== 'en' && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.courtMatrixTitle} · {resolveText(courtProfile.archetype, locale).text}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                  <p className="font-semibold text-[#D2B982]">{t.encyclopedia.courtAsPerson}</p>
                  <p className="mt-1 text-sm text-[#F5F1F5]">
                    {resolveText(courtProfile.asPerson, locale).text}
                  </p>
                </div>
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                  <p className="font-semibold text-[#D2B982]">{t.encyclopedia.courtAsEvent}</p>
                  <p className="mt-1 text-sm text-[#F5F1F5]">
                    {resolveText(courtProfile.asEvent, locale).text}
                  </p>
                </div>
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5 text-xs">
                  <p className="font-semibold text-[#D2B982]">{t.encyclopedia.courtAsAdvice}</p>
                  <p className="mt-1 text-sm text-[#F5F1F5]">
                    {resolveText(courtProfile.asAdvice, locale).text}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Typed Correspondences */}
          {correspondences.length > 0 && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.correspondencesTitle}
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {correspondences.map((corr) => {
                  const corrTrad = getTradition(corr.traditionId);
                  const corrNotes = corr.notes
                    ? resolveStrictLocaleText(corr.notes, locale)
                    : '';
                  return (
                    <div
                      key={corr.id}
                      className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#D2B982]">{corr.kind}</p>
                        {corrTrad && (
                          <span className="text-[10px] text-[#AAA5B8]">
                            {resolveText(corrTrad.name, locale).text}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-[#F5F1F5]">{formatCorrespondenceLine(corr)}</p>
                      {corrNotes && (
                        <p className="mt-0.5 text-[11px] text-[#AAA5B8]">{corrNotes}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Symbolism & Collapsible Atomic Breakdown (strictly scoped to active tradition) */}
          {((showEditorialLayers && (locale !== 'en' || Boolean(selectedCard.symbolism.en))) ||
            symbolismList.length > 0) && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.symbolism}
              </h2>
              {showEditorialLayers && (locale !== 'en' || Boolean(selectedCard.symbolism.en)) && (
                <p className="text-sm leading-relaxed text-[#C9C5D0]">
                  {pickLocalized(selectedCard.symbolism, locale)}
                </p>
              )}
              {symbolismList.length > 0 && (
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55">
                  <button
                    type="button"
                    data-no-swipe="true"
                    onClick={() => setSymbolismOpen((prev) => !prev)}
                    className="flex min-h-[42px] w-full items-center justify-between px-4 py-2 text-left text-xs font-semibold text-[#D2B982]"
                  >
                    <span>
                      {t.encyclopedia.atomicSymbolismTitle} ({symbolismList.length})
                    </span>
                    {symbolismOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {symbolismOpen && (
                    <div className="space-y-3 border-t border-[#77718D]/20 p-4">
                      {symbolismList.map((sym) => {
                        const obsText = resolveStrictLocaleText(sym.visualObservation, locale);
                        const interpText = resolveStrictLocaleText(sym.interpretation, locale);
                        if (!obsText && !interpText) return null;
                        return (
                          <div
                            key={sym.id}
                            className="space-y-1 rounded-lg border border-[#77718D]/15 bg-[#222438]/70 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#D2B982]">{sym.category}</span>
                              {sym.scope === 'deck_specific' && (
                                <span className="rounded border border-[#D2B982]/35 bg-[#D2B982]/10 px-1.5 py-0.5 text-[10px] text-[#D2B982]">
                                  {t.encyclopedia.deckSpecificBadge}:{' '}
                                  {resolveText(getDeck(sym.deckId)?.name, locale).text || sym.deckId}
                                </span>
                              )}
                            </div>
                            {obsText && (
                              <p className="text-[#AAA5B8]">
                                <strong className="text-[#F5F1F5]">{t.encyclopedia.visualObservation}: </strong>
                                {obsText}
                              </p>
                            )}
                            {interpText && (
                              <p className="text-[#C9C5D0]">
                                <strong className="text-[#F5F1F5]">{t.encyclopedia.meaningLabel}: </strong>
                                {interpText}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Collapsible Psychology Profile */}
          {psychology && (
            <div className="border-t border-[#77718D]/20 pt-5">
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55">
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => setPsychologyOpen((prev) => !prev)}
                  className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#D2B982]"
                >
                  <span>{t.encyclopedia.psychologyTitle}</span>
                  {psychologyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {psychologyOpen && (
                  <div className="space-y-3 border-t border-[#77718D]/20 p-4 text-xs">
                    {psychology.archetypes.some((a) => resolveStrictLocaleText(a, locale)) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyArchetypes}: </strong>
                        {psychology.archetypes
                          .map((a) => resolveStrictLocaleText(a, locale))
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.innerConflicts, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyConflicts}: </strong>
                        {resolveStrictLocaleText(psychology.innerConflicts, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.motivation, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyMotivation}: </strong>
                        {resolveStrictLocaleText(psychology.motivation, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.fears, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyFears}: </strong>
                        {resolveStrictLocaleText(psychology.fears, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.needs, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyNeeds}: </strong>
                        {resolveStrictLocaleText(psychology.needs, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.defenseStrategies, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyDefenses}: </strong>
                        {resolveStrictLocaleText(psychology.defenseStrategies, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.resources, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyResources}: </strong>
                        {resolveStrictLocaleText(psychology.resources, locale)}
                      </p>
                    )}
                    {resolveStrictLocaleText(psychology.development, locale) && (
                      <p className="text-[#C9C5D0]">
                        <strong className="text-[#F5F1F5]">{t.encyclopedia.psychologyDevelopment}: </strong>
                        {resolveStrictLocaleText(psychology.development, locale)}
                      </p>
                    )}
                    {psychology.reflectionQuestions.some((q) => resolveStrictLocaleText(q, locale)) && (
                      <div className="rounded-lg border border-[#D2B982]/20 bg-[#222438]/70 p-3">
                        <p className="font-semibold text-[#D2B982]">{t.encyclopedia.psychologyQuestions}</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-[#F5F1F5]">
                          {psychology.reflectionQuestions
                            .map((q) => resolveStrictLocaleText(q, locale))
                            .filter(Boolean)
                            .map((qText, i) => (
                              <li key={i}>{qText}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-[11px] text-[#AAA5B8]">
                      {resolveText(psychology.epistemicNote, locale).text}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Contexts (only shown when active tradition has sphere interpretations) */}
          {hasExplicitSpheres && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                  {t.encyclopedia.contextsTitle}
                </h2>
                {supportsReversed && (
                  <div className="flex gap-1.5 rounded-xl border border-[#77718D]/25 bg-[#171923]/70 p-1">
                    <button
                      type="button"
                      data-no-swipe="true"
                      onClick={() => setSphereOrientation('upright')}
                      className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        effectiveSphereOrientation === 'upright'
                          ? 'bg-[#D2B982] text-[#171923]'
                          : 'text-[#C9C5D0] hover:text-[#F5F1F5]'
                      }`}
                    >
                      {t.common.upright}
                    </button>
                    <button
                      type="button"
                      data-no-swipe="true"
                      onClick={() => setSphereOrientation('reversed')}
                      className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        effectiveSphereOrientation === 'reversed'
                          ? 'bg-[#B8A6A0] text-[#171923]'
                          : 'text-[#C9C5D0] hover:text-[#F5F1F5]'
                      }`}
                    >
                      {t.common.reversed}
                    </button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(() => {
                  const loveText = useNativeEditorial
                    ? effectiveSphereOrientation === 'upright'
                      ? selectedCard.uprightDetails.love[locale]
                      : selectedCard.reversedDetails.love[locale]
                    : resolveStrictLocaleText(activeV4Interp?.contexts.love, locale);
                  const careerText = useNativeEditorial
                    ? effectiveSphereOrientation === 'upright'
                      ? selectedCard.uprightDetails.career[locale]
                      : selectedCard.reversedDetails.career[locale]
                    : resolveStrictLocaleText(activeV4Interp?.contexts.career, locale);
                  const financeText = useNativeEditorial
                    ? effectiveSphereOrientation === 'upright'
                      ? selectedCard.uprightDetails.finance[locale]
                      : selectedCard.reversedDetails.finance[locale]
                    : resolveStrictLocaleText(activeV4Interp?.contexts.finance, locale);
                  const guidanceText = useNativeEditorial
                    ? effectiveSphereOrientation === 'upright'
                      ? selectedCard.uprightDetails.advice[locale]
                      : selectedCard.reversedDetails.warning[locale]
                    : effectiveSphereOrientation === 'upright'
                      ? resolveStrictLocaleText(uprightRes?.interpretation?.advice, locale)
                      : resolveStrictLocaleText(reversedRes?.interpretation?.warning, locale);

                  return (
                    <>
                      {loveText && (
                        <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                          <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextLove}</p>
                          <p className="mt-1 text-sm text-[#F5F1F5]">{loveText}</p>
                        </div>
                      )}
                      {careerText && (
                        <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                          <p className="text-xs font-semibold text-[#D2B982]">
                            {t.encyclopedia.contextCareer}
                          </p>
                          <p className="mt-1 text-sm text-[#F5F1F5]">{careerText}</p>
                        </div>
                      )}
                      {financeText && (
                        <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                          <p className="text-xs font-semibold text-[#D2B982]">
                            {t.encyclopedia.contextFinance}
                          </p>
                          <p className="mt-1 text-sm text-[#F5F1F5]">{financeText}</p>
                        </div>
                      )}
                      {guidanceText && (
                        <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                          <p
                            className={`text-xs font-semibold ${
                              effectiveSphereOrientation === 'upright' ? 'text-[#D2B982]' : 'text-[#B8A6A0]'
                            }`}
                          >
                            {effectiveSphereOrientation === 'upright'
                              ? t.encyclopedia.advice
                              : t.encyclopedia.warning}
                          </p>
                          <p className="mt-1 text-sm text-[#F5F1F5]">{guidanceText}</p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Sources & Provenance (Collapsed by default) */}
          <div className="space-y-3 border-t border-[#77718D]/20 pt-4 text-xs text-[#AAA5B8]">
            <div>
              <p className="font-semibold text-[#C9C5D0]">{t.encyclopedia.sourceTitle}</p>
              <p className="mt-1">{selectedCard.sourceAttribution}</p>
              <p className="mt-0.5">{selectedCard.license}</p>
            </div>
            {provenance.claims.length > 0 && (
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55">
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => setSourcesOpen((prev) => !prev)}
                  className="flex min-h-[40px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-[#D2B982]"
                >
                  <span>
                    {t.encyclopedia.sourcesAndClaimsBtn} ({provenance.sources.length})
                  </span>
                  {sourcesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {sourcesOpen && (
                  <div className="space-y-3 border-t border-[#77718D]/20 p-3.5 text-[11px]">
                    <div className="space-y-1.5">
                      {provenance.claims.map((claim) => (
                        <div key={claim.id} className="rounded-lg bg-[#222438]/70 p-2.5">
                          <p className="text-[#F5F1F5]">{resolveText(claim.statement, locale).text}</p>
                          <p className="mt-1 text-[#AAA5B8]">
                            {t.encyclopedia.originLabel}: {claim.origin} · {t.encyclopedia.confidenceLabel}:{' '}
                            {claim.confidence}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 border-t border-[#77718D]/20 pt-2">
                      {provenance.sources.map((src) => (
                        <p key={src.id} className="text-[#C9C5D0]">
                          • {src.author ? `${src.author} — ` : ''}
                          <span className="text-[#F5F1F5]">{src.title}</span>
                          {src.year ? ` (${src.year})` : ''} · {src.license}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={catalogSwipe.containerRef}
      key="catalog"
      {...catalogSwipe.containerProps}
      className="animate-view-up touch-pan-y"
    >
      <div style={catalogSwipe.dragStyle} className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
          {t.encyclopedia.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#C9C5D0]">{t.encyclopedia.subtitle}</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.encyclopedia.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#77718D] focus:border-[#D2B982] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'major', 'minor'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setArcanaFilter(type);
                if (type === 'major') setSuitFilter('all');
              }}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                arcanaFilter === type
                  ? 'bg-[#D2B982] text-[#171923]'
                  : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              {type === 'all'
                ? t.encyclopedia.allCards
                : type === 'major'
                  ? t.encyclopedia.majorArcana
                  : t.encyclopedia.minorArcana}
            </button>
          ))}
        </div>

        {arcanaFilter !== 'major' && (
          <div className="flex flex-wrap gap-2 border-t border-[#77718D]/20 pt-3">
            {(['all', 'wands', 'cups', 'swords', 'pentacles'] as const).map((suit) => (
              <button
                key={suit}
                type="button"
                onClick={() => {
                  setSuitFilter(suit);
                  if (suit !== 'all') setArcanaFilter('minor');
                }}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                  suitFilter === suit
                    ? 'border border-[#D2B982] bg-[#303044] text-[#D2B982]'
                    : 'bg-[#171923]/70 text-[#C9C5D0] hover:text-[#F5F1F5]'
                }`}
              >
                {t.encyclopedia.suits[suit]}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-8 text-center text-sm text-[#C9C5D0]">
          {t.common.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredCards.map((card) => {
            const isOpening = openingState?.cardId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleOpenCardWithWave(card)}
                className={`group flex flex-col items-center rounded-2xl border bg-[#222438] p-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#D2B982] ${
                  isOpening
                    ? 'border-[#D2B982] ring-1 ring-[#D2B982]/55'
                    : 'border-[#77718D]/20 hover:border-[#D2B982]/60'
                }`}
              >
                <TarotCardArt
                  card={card}
                  locale={locale}
                  size="fluid"
                  shineTrigger={isOpening ? openingState.burst : undefined}
                />
                <span className="mt-2.5 line-clamp-1 text-xs font-medium text-[#C9C5D0] group-hover:text-[#F5F1F5]">
                  {(card.keywords[locale] ?? card.keywords.ru).slice(0, 2).join(' · ')}
                </span>
              </button>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
