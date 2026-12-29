import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Search, Settings } from 'lucide-react';
import {
  getAvailableContexts,
  getClaimsAndSources,
  getCorrespondences,
  getCourtRankProfile,
  getDeck,
  getDeckForTradition,
  getInterpretation,
  getInterpretationProvenance,
  getMajorEsotericLayer,
  getNumerologyProfilesForCard,
  getPsychologyProfile,
  getSymbolism,
  getTradition,
  resolveText,
  type ResolvedInterpretationResult,
} from '../adapters/knowledgeAdapter';
import { getCardsCatalogCache, getLoadedCardsCatalogIfCached } from '../data/cards';
import { createKeyedAsyncCache } from '../data/knowledge/asyncCache';
import type { ExpansionMajorEsotericEntry } from '../data/knowledge/expansionModule';
import { localizeCorrespondenceTerm } from '../data/tarotLibrary';
import { SOURCES_BY_ID } from '../data/knowledge/sourcesAndClaims';
import type {
  ArcanaType,
  InterpretationConfigSnapshot,
  Locale,
  UserSettings,
  TarotCard,
  TarotSuit,
} from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationSystemMode,
  Claim,
  Correspondence,
  CourtRankProfile,
  InterpretationContextKey,
  InterpretationDisplayMode,
  NumerologyProfile,
  PsychologyProfile,
  RecordProvenanceV42,
  Source,
  SymbolElement,
  TraditionId,
} from '../domain/types/knowledge';
import { buildEditorialEnglishFallback } from '../domain/deck';
import {
  sanitizeInterpretationConfig,
  type AdditionalTraditionsVisibilityOptions,
} from '../domain/interpretationVisibility';
import { useAsyncCachedResource, useKeyedAsyncResource } from '../hooks/useAsyncCachedResource';
import { useSwipeBack } from '../hooks/useSwipeBack';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import {
  InterpretationSettingsPanel,
  useShowAdditionalTraditions,
} from '../components/InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from '../components/KnowledgeStateNotice';
import { ProvenanceFooter, useShowProvenanceUi } from '../components/ProvenanceFooter';
import { TarotCardArt } from '../components/TarotCardArt';
import {
  loadEncyclopediaReviewConfig,
  saveEncyclopediaReviewConfig,
  selectEncyclopediaStandaloneTradition,
  toggleEncyclopediaAdditionalTradition,
} from '../infrastructure/encyclopediaReview';

interface EncyclopediaViewProps {
  locale: Locale;
  settings?: UserSettings;
  interpretationConfig?: InterpretationConfigSnapshot;
  onUpdateSettings?: (next: UserSettings) => Promise<void>;
  onBack: () => void;
  initialCardId?: string;
}

function formatCorrespondenceLine(corr: Correspondence, locale: Locale): string {
  switch (corr.kind) {
    case 'hebrew_letter':
      return `${corr.letterName} (${corr.hebrewChar})${corr.gematria ? ` · ${corr.gematria}` : ''}`;
    case 'tree_of_life_path':
      return `${corr.label} (${corr.fromSephirah} — ${corr.toSephirah})`;
    case 'sephirah':
      return `Sephirah ${corr.sephirahNumber}: ${corr.sephirahName}`;
    case 'astrological_decan':
      return `${localizeCorrespondenceTerm(corr.sign, locale)} (${corr.decanIndex} decan, ${corr.degreeRange}) · ${localizeCorrespondenceTerm(corr.rulerPlanet, locale)}`;
    case 'planetary':
      return localizeCorrespondenceTerm(corr.planet, locale);
    case 'zodiac':
      return localizeCorrespondenceTerm(corr.sign, locale);
    case 'elemental':
      return localizeCorrespondenceTerm(corr.element, locale);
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

export interface EncyclopediaCardDetailData {
  focusedTraditionId?: TraditionId;
  supportsReversed: boolean;
  showEditorialLayers: boolean;
  uprightRes?: ResolvedInterpretationResult;
  reversedRes?: ResolvedInterpretationResult;
  symbolismList: SymbolElement[];
  psychology?: PsychologyProfile;
  correspondences: Correspondence[];
  numerologyList: NumerologyProfile[];
  courtProfile?: CourtRankProfile;
  majorEsoteric?: ExpansionMajorEsotericEntry;
  provenance: {
    claims: Claim[];
    sources: Source[];
  };
}

export function getEncyclopediaDetailCacheKey(
  cardId: string,
  config: InterpretationConfigSnapshot
): string {
  const isAdditionalOnly = config.interpretationDisplayMode === 'additional_only';
  const focusedTraditionId = isAdditionalOnly
    ? config.standaloneTraditionId ?? ''
    : config.baseInterpretationSystem;
  const additionalKey =
    config.interpretationDisplayMode === 'comparison'
      ? [...config.enabledAdditionalTraditions].sort().join(',')
      : '';
  return `${cardId}|${config.interpretationSystemMode ?? 'legacy'}|${config.interpretationDisplayMode}|${focusedTraditionId}|${additionalKey}`;
}

export const encyclopediaDetailCache = createKeyedAsyncCache<
  [{ cardId: string; config: InterpretationConfigSnapshot }],
  EncyclopediaCardDetailData
>(async ({ cardId, config }) => {
  const isAdditionalOnly = config.interpretationDisplayMode === 'additional_only';
  const focusedTraditionId: TraditionId | undefined = isAdditionalOnly
    ? config.standaloneTraditionId
    : config.baseInterpretationSystem;

  const activeTraditionObj = focusedTraditionId ? getTradition(focusedTraditionId) : undefined;
  const supportsReversed = activeTraditionObj ? activeTraditionObj.supportsReversed : false;
  const activeDeckId = focusedTraditionId ? getDeckForTradition(focusedTraditionId) : undefined;

  const psychologyTraditionId: TraditionId | undefined =
    focusedTraditionId === 'arcana_editorial' || focusedTraditionId === 'jungian_lens'
      ? focusedTraditionId
      : undefined;

  const corrTraditionsToLoad: TraditionId[] = [];
  if (focusedTraditionId) corrTraditionsToLoad.push(focusedTraditionId);
  if (config.interpretationDisplayMode === 'comparison') {
    for (const addId of config.enabledAdditionalTraditions) {
      if (!corrTraditionsToLoad.includes(addId)) corrTraditionsToLoad.push(addId);
    }
  }

  const showEditorialLayers = focusedTraditionId === 'arcana_editorial';

  const comparisonPromises =
    config.interpretationDisplayMode === 'comparison'
      ? config.enabledAdditionalTraditions.map(async (addId) => {
          const deckId = getDeckForTradition(addId);
          const up = await getInterpretation({
            cardId,
            traditionId: addId,
            orientation: 'upright',
            context: 'general',
            deckId,
          });
          const rev = getTradition(addId)?.supportsReversed
            ? await getInterpretation({
                cardId,
                traditionId: addId,
                orientation: 'reversed',
                context: 'general',
                deckId,
              })
            : undefined;
          return [up, rev] as const;
        })
      : [];

  const [
    uprightRes,
    reversedRes,
    symbolismList,
    psychology,
    corrGroups,
    numerologyList,
    courtProfile,
    majorEsoteric,
    comparisonPairs,
  ] = await Promise.all([
    focusedTraditionId
      ? getInterpretation({
          cardId,
          traditionId: focusedTraditionId,
          orientation: 'upright',
          context: 'general',
        })
      : Promise.resolve(undefined),
    focusedTraditionId
      ? getInterpretation({
          cardId,
          traditionId: focusedTraditionId,
          orientation: 'reversed',
          context: 'general',
        })
      : Promise.resolve(undefined),
    focusedTraditionId
      ? getSymbolism(cardId, activeDeckId, {
          traditionId: focusedTraditionId,
          includeGeneral: focusedTraditionId === 'arcana_editorial',
        })
      : Promise.resolve<SymbolElement[]>([]),
    psychologyTraditionId
      ? getPsychologyProfile(cardId, psychologyTraditionId)
      : Promise.resolve(undefined),
    Promise.all(corrTraditionsToLoad.map((tid) => getCorrespondences(cardId, tid))),
    showEditorialLayers ? getNumerologyProfilesForCard(cardId) : Promise.resolve<NumerologyProfile[]>([]),
    showEditorialLayers ? getCourtRankProfile(cardId) : Promise.resolve(undefined),
    showEditorialLayers ? getMajorEsotericLayer(cardId) : Promise.resolve(undefined),
    Promise.all(comparisonPromises),
  ]);

  const correspondences = corrGroups.flat();

  const claimRefIds = new Set<string>();
  const recordSourceRefIds = new Set<string>();
  const collectInterpProvenance = (interp: NonNullable<typeof uprightRes>['interpretation']) => {
    if (!interp) return;
    interp.claimRefs.forEach((c) => claimRefIds.add(c));
    interp.provenance?.sourceRefs.forEach((s) => recordSourceRefIds.add(s));
    if (interp.contextProvenance) {
      Object.values(interp.contextProvenance).forEach((cp) => {
        cp?.sourceRefs.forEach((s) => recordSourceRefIds.add(s));
      });
    }
  };

  collectInterpProvenance(uprightRes?.interpretation);
  collectInterpProvenance(reversedRes?.interpretation);
  for (const [addUp, addRev] of comparisonPairs) {
    collectInterpProvenance(addUp.interpretation);
    collectInterpProvenance(addRev?.interpretation);
  }
  symbolismList.forEach((s) => {
    s.claimRefs.forEach((c) => claimRefIds.add(c));
    s.provenance?.sourceRefs.forEach((sr) => recordSourceRefIds.add(sr));
  });
  psychology?.claimRefs.forEach((c) => claimRefIds.add(c));
  psychology?.provenance?.sourceRefs.forEach((sr) => recordSourceRefIds.add(sr));
  correspondences.forEach((corr) => {
    corr.claimRefs.forEach((c) => claimRefIds.add(c));
    corr.provenance?.sourceRefs.forEach((sr) => recordSourceRefIds.add(sr));
  });
  numerologyList.forEach((n) => n.claimRefs.forEach((c) => claimRefIds.add(c)));
  courtProfile?.claimRefs.forEach((c) => claimRefIds.add(c));

  const baseProvenance = getClaimsAndSources(Array.from(claimRefIds));
  const seenSourceIds = new Set(baseProvenance.sources.map((s) => s.id));
  const mergedSources: Source[] = [...baseProvenance.sources];
  for (const srId of recordSourceRefIds) {
    if (seenSourceIds.has(srId)) continue;
    const src = SOURCES_BY_ID[srId];
    if (src) {
      seenSourceIds.add(srId);
      mergedSources.push(src);
    }
  }

  return {
    focusedTraditionId,
    supportsReversed,
    showEditorialLayers,
    uprightRes,
    reversedRes,
    symbolismList,
    psychology,
    correspondences,
    numerologyList,
    courtProfile,
    majorEsoteric,
    provenance: {
      claims: baseProvenance.claims,
      sources: mergedSources,
    },
  };
});

export async function warmEncyclopediaCardDetail(
  cardId: string,
  config?: InterpretationConfigSnapshot,
  options?: AdditionalTraditionsVisibilityOptions
): Promise<EncyclopediaCardDetailData> {
  const effectiveConfig = sanitizeInterpretationConfig(
    config ?? loadEncyclopediaReviewConfig(options),
    options
  );
  const key = getEncyclopediaDetailCacheKey(cardId, effectiveConfig);
  return encyclopediaDetailCache.load(key, { cardId, config: effectiveConfig });
}

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  locale,
  settings,
  interpretationConfig,
  onUpdateSettings,
  onBack,
  initialCardId,
}) => {
  const showProvenance = useShowProvenanceUi();
  const showAdditionalTraditions = useShowAdditionalTraditions();
  const [localConfig, setLocalConfig] = useState<InterpretationConfigSnapshot>(() =>
    loadEncyclopediaReviewConfig({ showAdditionalTraditions })
  );
  const effectiveConfig = useMemo(
    () => sanitizeInterpretationConfig({
      ...localConfig,
      ...(interpretationConfig ? {
        interpretationSystemMode: interpretationConfig.interpretationSystemMode,
        baseInterpretationSystem: interpretationConfig.baseInterpretationSystem,
      } : {}),
    }, { showAdditionalTraditions }),
    [localConfig, interpretationConfig, showAdditionalTraditions]
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSavedNotice, setSettingsSavedNotice] = useState(false);
  const [search, setSearch] = useState('');
  const [arcanaFilter, setArcanaFilter] = useState<'all' | ArcanaType>('all');
  const [suitFilter, setSuitFilter] = useState<'all' | TarotSuit>('all');
  const catalogState = useAsyncCachedResource(getCardsCatalogCache());
  const [selectedCard, setSelectedCard] = useState<TarotCard | null>(() => {
    if (!initialCardId) return null;
    const cached = getLoadedCardsCatalogIfCached();
    return cached?.cardsById[initialCardId] ?? cached?.allCards.find((c) => c.id === initialCardId) ?? null;
  });
  const appliedInitialCardIdRef = useRef<string | undefined>(
    selectedCard && initialCardId ? initialCardId : undefined
  );
  const [sphereOrientation, setSphereOrientation] = useState<'upright' | 'reversed'>('upright');
  const [psychologyOpen, setPsychologyOpen] = useState(false);
  const [symbolismOpen, setSymbolismOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [openingState, setOpeningState] = useState<{ cardId: string; burst: number } | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const savedNoticeTimerRef = useRef<number | null>(null);
  const catalogScrollRef = useRef(0);
  const cardDetailScrollRef = useRef(0);
  const hadSelectedCardRef = useRef(false);
  const hadSettingsOpenRef = useRef(false);

  const detailCacheKey =
    selectedCard && !settingsOpen
      ? getEncyclopediaDetailCacheKey(selectedCard.id, effectiveConfig)
      : null;
  const detailState = useKeyedAsyncResource(encyclopediaDetailCache, detailCacheKey, [
    { cardId: selectedCard?.id ?? '', config: effectiveConfig },
  ]);

  useEffect(() => {
    if (!initialCardId) {
      appliedInitialCardIdRef.current = undefined;
      return;
    }
    if (appliedInitialCardIdRef.current === initialCardId) return;
    if (!catalogState.data) return;
    const found =
      catalogState.data.cardsById[initialCardId] ??
      catalogState.data.allCards.find((c) => c.id === initialCardId);
    appliedInitialCardIdRef.current = initialCardId;
    if (found) {
      setSelectedCard(found);
    }
  }, [initialCardId, catalogState.data]);

  const updateConfig = useCallback(
    (next: InterpretationConfigSnapshot) => {
      const saved = saveEncyclopediaReviewConfig(next, { showAdditionalTraditions });
      setLocalConfig(saved);
      setSettingsSavedNotice(true);
      if (typeof window !== 'undefined') {
        if (savedNoticeTimerRef.current !== null) {
          window.clearTimeout(savedNoticeTimerRef.current);
        }
        savedNoticeTimerRef.current = window.setTimeout(() => {
          savedNoticeTimerRef.current = null;
          setSettingsSavedNotice(false);
        }, 2000);
      }
    },
    [showAdditionalTraditions]
  );

  const handleSelectSystemMode = useCallback(
    (mode: InterpretationSystemMode) => {
      const baseId: BaseInterpretationSystem = mode === 'rws' ? 'rws' : 'arcana_editorial';
      if (onUpdateSettings && settings) {
        void onUpdateSettings({
          ...settings,
          interpretationSystemMode: mode,
          baseInterpretationSystem: baseId,
          preferredTradition: baseId,
        });
      } else {
        updateConfig({ ...effectiveConfig, interpretationSystemMode: mode, baseInterpretationSystem: baseId });
      }
    },
    [effectiveConfig, onUpdateSettings, settings, updateConfig]
  );

  const handleSelectDisplayMode = useCallback(
    (mode: InterpretationDisplayMode) => {
      updateConfig({
        ...effectiveConfig,
        interpretationDisplayMode: mode,
        standaloneTraditionId:
          effectiveConfig.standaloneTraditionId ?? effectiveConfig.enabledAdditionalTraditions[0],
      });
    },
    [effectiveConfig, updateConfig]
  );

  const handleToggleAdditional = useCallback(
    (tradId: AdditionalTraditionId) => {
      updateConfig(toggleEncyclopediaAdditionalTradition(effectiveConfig, tradId));
    },
    [effectiveConfig, updateConfig]
  );

  const handleSelectStandalone = useCallback(
    (tradId: AdditionalTraditionId | undefined) => {
      updateConfig(selectEncyclopediaStandaloneTradition(effectiveConfig, tradId));
    },
    [effectiveConfig, updateConfig]
  );

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
      if (savedNoticeTimerRef.current !== null) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
    };
  }, []);

  const closeCardDetail = useCallback(() => {
    setSelectedCard(null);
  }, []);

  const openSettings = useCallback(() => {
    if (selectedCard && typeof window !== 'undefined') {
      cardDetailScrollRef.current = window.scrollY;
    }
    setSettingsOpen(true);
  }, [selectedCard]);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const settingsSwipe = useSwipeBack({
    enabled: settingsOpen,
    onBack: closeSettings,
    resetKey: 'settings',
  });

  const detailSwipe = useSwipeBack({
    enabled: Boolean(selectedCard) && !settingsOpen,
    onBack: closeCardDetail,
    resetKey: selectedCard?.id ?? null,
  });

  const catalogSwipe = useSwipeBack({
    enabled: !selectedCard && !settingsOpen,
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
    const cards = catalogState.data?.allCards ?? [];
    const q = search.trim().toLowerCase();
    return cards.filter((card) => {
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
  }, [catalogState.data, search, arcanaFilter, suitFilter, locale]);

  const t = UI_COPY[locale];

  useLayoutEffect(() => {
    if (settingsOpen) {
      hadSettingsOpenRef.current = true;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      return;
    }
    if (!hadSettingsOpenRef.current) return;
    hadSettingsOpenRef.current = false;
    if (!selectedCard) return;
    const savedCardTop = cardDetailScrollRef.current;
    const restoreCardScroll = () => {
      window.scrollTo({ top: savedCardTop, left: 0, behavior: 'auto' });
    };
    restoreCardScroll();
    const rafId = window.requestAnimationFrame(restoreCardScroll);
    return () => window.cancelAnimationFrame(rafId);
  }, [settingsOpen, selectedCard]);

  if (settingsOpen) {
    return (
      <div
        ref={settingsSwipe.containerRef}
        key="encyclopedia-settings"
        {...settingsSwipe.containerProps}
        className="animate-view-up mx-auto max-w-3xl touch-pan-y"
      >
        <div style={settingsSwipe.dragStyle} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={closeSettings}
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>
                {selectedCard ? pickLocalized(selectedCard.name, locale) : t.encyclopedia.title}
              </span>
            </button>
            {settingsSavedNotice && (
              <span className="rounded-lg border border-[#D2B982]/40 bg-[#D2B982]/10 px-2.5 py-1 text-xs font-medium text-[#D2B982]">
                {t.encyclopedia.settingsSavedNote}
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
              {t.encyclopedia.settingsTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#C9C5D0]">
              {t.encyclopedia.settingsSubtitle}
            </p>
          </div>

          <InterpretationSettingsPanel
            locale={locale}
            config={effectiveConfig}
            standaloneSelectId="encyclopedia-standalone-select"
            onSelectSystemMode={handleSelectSystemMode}
            onSelectDisplayMode={handleSelectDisplayMode}
            onToggleAdditional={handleToggleAdditional}
            onSelectStandalone={handleSelectStandalone}
          />

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={closeSettings}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90"
            >
              {selectedCard ? t.encyclopedia.backToCardCta : t.encyclopedia.settingsDoneCta}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (selectedCard) {
    const isAdditionalOnly = effectiveConfig.interpretationDisplayMode === 'additional_only';
    const focusedTraditionId: TraditionId | undefined = isAdditionalOnly
      ? effectiveConfig.standaloneTraditionId
      : effectiveConfig.baseInterpretationSystem;
    const activeTraditionObj = focusedTraditionId ? getTradition(focusedTraditionId) : undefined;
    const supportsReversed = activeTraditionObj ? activeTraditionObj.supportsReversed : false;
    const effectiveSphereOrientation = supportsReversed ? sphereOrientation : 'upright';
    const showEditorialLayers = focusedTraditionId === 'arcana_editorial';

    const detailData = detailState.data;
    const uprightRes = detailData?.uprightRes;
    const reversedRes = detailData?.reversedRes;
    const symbolismList = detailData?.symbolismList ?? [];
    const psychology = detailData?.psychology;
    const correspondences = detailData?.correspondences ?? [];
    const numerologyList = detailData?.numerologyList ?? [];
    const courtProfile = detailData?.courtProfile;
    const majorEsoteric = detailData?.majorEsoteric;
    const provenance = detailData?.provenance ?? { claims: [], sources: [] };

    const useNativeEditorial = focusedTraditionId === 'arcana_editorial' && locale !== 'en';
    const cardKeywords = selectedCard.keywords[locale] ?? selectedCard.keywords.ru;
    const activeV4Interp =
      effectiveSphereOrientation === 'upright'
        ? uprightRes?.interpretation
        : reversedRes?.interpretation;

    const contextCards = getAvailableContexts(activeV4Interp)
      .map((ctxKey): {
        key: InterpretationContextKey;
        label: string;
        text: string;
        provenance: RecordProvenanceV42 | undefined;
        isWellbeing: boolean;
      } | null => {
        const text = resolveStrictLocaleText(activeV4Interp?.contexts[ctxKey], locale);
        if (!text) return null;
        return {
          key: ctxKey,
          label: t.encyclopedia.contextLabels[ctxKey],
          text,
          provenance: getInterpretationProvenance(activeV4Interp, ctxKey),
          isWellbeing: ctxKey === 'wellbeing',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const reversedWarningText =
      effectiveSphereOrientation === 'reversed'
        ? useNativeEditorial
          ? selectedCard.reversedDetails.warning[locale]
          : resolveStrictLocaleText(reversedRes?.interpretation?.warning, locale)
        : '';

    const hasExplicitSpheres = contextCards.length > 0 || Boolean(reversedWarningText);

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
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#D2B982]">
                    {selectedCard.arcanaType === 'major'
                      ? `${t.encyclopedia.majorArcana} · ${selectedCard.romanNumeral}`
                      : `${t.encyclopedia.minorArcana} · ${
                          selectedCard.suit ? t.encyclopedia.suits[selectedCard.suit] : ''
                        }`}
                  </p>
                  <h1 className="mt-1 font-display text-3xl font-semibold text-[#F5F1F5]">
                    {pickLocalized(selectedCard.name, locale)}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={openSettings}
                  aria-label={t.encyclopedia.settingsButtonLabel}
                  title={t.encyclopedia.settingsButtonLabel}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#77718D]/30 bg-[#171923]/75 text-[#D2B982] transition-colors hover:border-[#D2B982]/70 hover:bg-[#303044]"
                >
                  <Settings className="h-5 w-5" />
                </button>
              </div>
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
                config={effectiveConfig}
                orientation="upright"
                card={selectedCard}
                cardId={selectedCard.id}
              />
            </div>

            {(!isAdditionalOnly || !focusedTraditionId || supportsReversed) && (
              <div className="space-y-2.5 border-t border-[#77718D]/15 pt-4">
                <h2 className="font-display text-xl font-semibold text-[#B8A6A0]">
                  {t.common.reversed}
                </h2>
                <CardInterpretationBlocks
                  locale={locale}
                  config={effectiveConfig}
                  orientation="reversed"
                  card={selectedCard}
                  cardId={selectedCard.id}
                />
              </div>
            )}
          </div>

          {detailState.status === 'loading' && <KnowledgeLoadingNotice locale={locale} />}
          {detailState.status === 'error' && (
            <KnowledgeErrorNotice locale={locale} onRetry={detailState.retry} />
          )}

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
                  <span className="text-[#F5F1F5]">
                    {locale === 'en'
                      ? majorEsoteric.treeOfLifePath.replace(/(\d+)-й путь/g, 'Path $1')
                      : locale === 'uk'
                        ? majorEsoteric.treeOfLifePath.replace(/(\d+)-й путь/g, '$1-й шлях')
                        : majorEsoteric.treeOfLifePath}
                  </span>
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
                        <p className="font-semibold text-[#D2B982]">
                          {t.encyclopedia.correspondenceKinds[corr.kind]}
                        </p>
                        {corrTrad && (
                          <span className="text-[11px] text-[#AAA5B8]">
                            {resolveText(corrTrad.name, locale).text}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-[#F5F1F5]">
                        {formatCorrespondenceLine(corr, locale)}
                      </p>
                      {corrNotes && (
                        <p className="mt-0.5 text-[11px] text-[#AAA5B8]">{corrNotes}</p>
                      )}
                      <ProvenanceFooter
                        locale={locale}
                        provenance={corr.provenance}
                        compact
                        className="mt-1"
                      />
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
                    onClick={() => setSymbolismOpen((prev) => !prev)}
                    className="flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-left text-xs font-semibold text-[#D2B982]"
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
                        const deckName =
                          sym.scope === 'deck_specific'
                            ? resolveText(getDeck(sym.deckId)?.name, locale).text || sym.deckId
                            : undefined;
                        return (
                          <div
                            key={sym.id}
                            className="space-y-1 rounded-lg border border-[#77718D]/15 bg-[#222438]/70 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#D2B982]">
                                {t.encyclopedia.symbolCategories[sym.category]}
                              </span>
                              {deckName && (
                                <span className="text-[11px] text-[#AAA5B8]">
                                  {t.encyclopedia.deckSpecificBadge}: {deckName}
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
                            <ProvenanceFooter
                              locale={locale}
                              provenance={sym.provenance}
                              compact
                              className="pt-0.5"
                            />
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
                    <ProvenanceFooter
                      locale={locale}
                      provenance={psychology.provenance}
                      editorialStatus={psychology.editorialStatus}
                      compact
                    />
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
                      onClick={() => setSphereOrientation('upright')}
                      className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:py-1 ${
                        effectiveSphereOrientation === 'upright'
                          ? 'bg-[#D2B982] text-[#171923]'
                          : 'text-[#C9C5D0] hover:text-[#F5F1F5]'
                      }`}
                    >
                      {t.common.upright}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSphereOrientation('reversed')}
                      className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:py-1 ${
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
                {contextCards.map((ctx) => (
                  <div
                    key={ctx.key}
                    className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5"
                  >
                    <p className="text-xs font-semibold text-[#D2B982]">{ctx.label}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#F5F1F5]">{ctx.text}</p>
                    {ctx.isWellbeing && (
                      <p className="mt-1.5 text-[11px] text-[#AAA5B8]">
                        {t.daily.wellbeingDisclaimer}
                      </p>
                    )}
                    <ProvenanceFooter
                      locale={locale}
                      provenance={ctx.provenance}
                      compact
                      className="mt-1.5"
                    />
                  </div>
                ))}
                {reversedWarningText && (
                  <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                    <p className="text-xs font-semibold text-[#B8A6A0]">
                      {t.encyclopedia.warning}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#F5F1F5]">
                      {reversedWarningText}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sources & Provenance (Collapsed by default, hidden when SHOW_PROVENANCE_UI = false) */}
          {showProvenance && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-4 text-xs text-[#AAA5B8]">
              <div>
                <p className="font-semibold text-[#C9C5D0]">{t.encyclopedia.sourceTitle}</p>
                <p className="mt-1">
                  {locale === 'en' && selectedCard.sourceAttribution.includes('Библиотека')
                    ? 'Rider–Waite–Smith Tradition · ARCANA Library v4.2.0'
                    : locale === 'uk' && selectedCard.sourceAttribution.includes('Библиотека')
                      ? 'Традиція Rider–Waite–Smith · Бібліотека ARCANA v4.2.0'
                      : selectedCard.sourceAttribution}
                </p>
              </div>
              {(provenance.claims.length > 0 || provenance.sources.length > 0) && (
                <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55">
                  <button
                    type="button"
                    onClick={() => setSourcesOpen((prev) => !prev)}
                    className="flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-[#D2B982]"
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
                              {t.encyclopedia.originLabel}: {t.encyclopedia.provenanceOrigins[claim.origin]} ·{' '}
                              {t.encyclopedia.confidenceLabel}:{' '}
                              {t.encyclopedia.confidenceLevels[claim.confidence]}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1.5 border-t border-[#77718D]/20 pt-2">
                        {provenance.sources.map((src) => (
                          <p key={src.id} className="text-[#C9C5D0]">
                            • {src.author ? `${src.author} — ` : ''}
                            <span className="text-[#F5F1F5]">{src.title}</span>
                            {src.year ? ` (${src.year})` : ''}
                            {src.section ? ` · ${src.section}` : ''}
                            {src.page ? ` · ${src.page}` : ''}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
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

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
            {t.encyclopedia.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C9C5D0]">{t.encyclopedia.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openSettings}
          aria-label={t.encyclopedia.settingsButtonLabel}
          title={t.encyclopedia.settingsButtonLabel}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#77718D]/30 bg-[#222438] text-[#D2B982] transition-colors hover:border-[#D2B982]/70 hover:bg-[#303044]"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.encyclopedia.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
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
              className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium sm:min-h-[40px] sm:py-1.5 ${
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
                className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium sm:min-h-[40px] sm:py-1.5 ${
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

      {catalogState.status === 'loading' ? (
        <KnowledgeLoadingNotice locale={locale} />
      ) : catalogState.status === 'error' ? (
        <KnowledgeErrorNotice locale={locale} onRetry={catalogState.retry} />
      ) : filteredCards.length === 0 ? (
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
