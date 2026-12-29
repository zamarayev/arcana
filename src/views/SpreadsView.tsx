import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Search, Sun } from 'lucide-react';
import { getCardsCatalogCache, loadAllCards } from '../data/cards';
import { getSpreadCatalogCache, SPREAD_CATEGORIES } from '../data/spreads';
import {
  buildCardInterpretationSnapshots,
  shuffleCards,
  type ShuffledDrawItem,
} from '../domain/deck';
import { resolveReadingContextKey, synthesizeReading } from '../domain/synthesis';
import type {
  DrawnCardRecord,
  InterpretationConfigSnapshot,
  Locale,
  ReadingRecord,
  Spread,
  SpreadCategorySlug,
  SpreadContext,
  SpreadPeriod,
} from '../domain/types';
import { resolveText } from '../adapters/knowledgeAdapter';
import type { TraditionId } from '../domain/types/knowledge';
import { sanitizeInterpretationConfig } from '../domain/interpretationVisibility';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import { useShowAdditionalTraditions } from '../components/InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from '../components/KnowledgeStateNotice';
import { useShowProvenanceUi } from '../components/ProvenanceFooter';
import { ReadingSynthesisPanel } from '../components/ReadingSynthesisPanel';
import { ReadingComparisonSynthesisPanel } from '../components/ReadingComparisonSynthesisPanel';
import { TarotCardArt } from '../components/TarotCardArt';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';
import { useSwipeBack } from '../hooks/useSwipeBack';

interface SpreadsViewProps {
  locale: Locale;
  allowReversed: boolean;
  preferredTradition?: TraditionId;
  interpretationConfig?: InterpretationConfigSnapshot;
  syncEnabled: boolean;
  onSaveReading: (reading: ReadingRecord) => Promise<void>;
  onOpenEncyclopedia: () => void;
  onOpenSolar: () => void;
  onOpenHistory: () => void;
}

type Stage = 'catalog' | 'detail' | 'draw' | 'result';

export const SpreadsView: React.FC<SpreadsViewProps> = ({
  locale,
  allowReversed,
  preferredTradition = 'arcana_editorial',
  interpretationConfig,
  syncEnabled,
  onSaveReading,
  onOpenEncyclopedia,
  onOpenSolar,
  onOpenHistory,
}) => {
  const t = UI_COPY[locale];
  const showProvenance = useShowProvenanceUi();
  const showAdditionalTraditions = useShowAdditionalTraditions();
  const effectiveConfig: InterpretationConfigSnapshot = useMemo(
    () =>
      sanitizeInterpretationConfig(
        interpretationConfig ?? {
          baseInterpretationSystem: preferredTradition === 'rws' ? 'rws' : 'arcana_editorial',
          enabledAdditionalTraditions: [],
          interpretationDisplayMode: 'primary',
        },
        { showAdditionalTraditions }
      ),
    [interpretationConfig, preferredTradition, showAdditionalTraditions]
  );

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | SpreadCategorySlug>('all');
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState<
    'all' | SpreadPeriod | SpreadContext
  >('all');

  const [stage, setStage] = useState<Stage>('catalog');
  const [activeSpread, setActiveSpread] = useState<Spread | null>(null);
  const [chosenPeriod, setChosenPeriod] = useState<SpreadPeriod | SpreadContext | undefined>(
    undefined
  );
  const [question, setQuestion] = useState('');

  const spreadCatalogState = useAsyncCachedResource(getSpreadCatalogCache());
  const catalogSpreads = useMemo(
    () => spreadCatalogState.data?.spreads ?? [],
    [spreadCatalogState.data]
  );

  // Interactive draw state
  const catalogState = useAsyncCachedResource(
    getCardsCatalogCache(),
    stage === 'draw' || stage === 'result'
  );
  const [deckPool, setDeckPool] = useState<ShuffledDrawItem[]>([]);
  const [drawnCards, setDrawnCards] = useState<DrawnCardRecord[]>([]);
  const [savedReading, setSavedReading] = useState<ReadingRecord | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [sessionError, setSessionError] = useState(false);
  const [note, setNote] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const completionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (completionTimerRef.current !== null) {
        window.clearTimeout(completionTimerRef.current);
      }
    };
  }, []);

  const filteredSpreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogSpreads.filter((spread) => {
      if (selectedCategory !== 'all' && !spread.categorySlugs.includes(selectedCategory)) {
        return false;
      }
      if (selectedPeriodFilter !== 'all') {
        const supports =
          spread.supportedPeriods.includes(selectedPeriodFilter as SpreadPeriod) ||
          spread.supportedContexts.includes(selectedPeriodFilter as SpreadContext);
        if (!supports) return false;
      }
      if (!q) return true;
      return (
        pickLocalized(spread.name, locale).toLowerCase().includes(q) ||
        pickLocalized(spread.shortDescription, locale).toLowerCase().includes(q)
      );
    });
  }, [catalogSpreads, search, selectedCategory, selectedPeriodFilter, locale]);

  const openSpreadDetail = (spread: Spread) => {
    const validOptions: (SpreadPeriod | SpreadContext)[] = [
      ...spread.supportedPeriods,
      ...spread.supportedContexts,
    ];
    setActiveSpread(spread);
    setChosenPeriod(validOptions[0]);
    setQuestion('');
    setStage('detail');
  };

  const clearCompletionTimer = () => {
    if (completionTimerRef.current !== null) {
      window.clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }
  };

  const handleStageBack = useCallback(() => {
    if (stage === 'draw') {
      clearCompletionTimer();
      setIsCompleting(false);
      setStage('detail');
    } else if (stage === 'detail' || stage === 'result') {
      setStage('catalog');
    }
  }, [stage]);

  const swipeBack = useSwipeBack({
    enabled: stage !== 'catalog',
    onBack: handleStageBack,
    resetKey: stage,
  });

  const beginDrawSession = async () => {
    if (!activeSpread || isStartingSession) return;
    clearCompletionTimer();
    setIsStartingSession(true);
    setSessionError(false);
    try {
      const allCards = await loadAllCards();
      const pool = shuffleCards(allCards, allowReversed && activeSpread.allowReversed);
      setDeckPool(pool);
      setDrawnCards([]);
      setSavedReading(null);
      setIsCompleting(false);
      setNote('');
      setTagsInput('');
      setNoteSaved(false);
      setStage('draw');
    } catch {
      setSessionError(true);
    } finally {
      setIsStartingSession(false);
    }
  };

  const finalizeReading = async (finalCards: DrawnCardRecord[], delayMs = 720) => {
    if (!activeSpread || isCompleting) return;
    clearCompletionTimer();
    setIsCompleting(true);
    setSessionError(false);
    try {
      const now = new Date().toISOString();
      const mappedContext = resolveReadingContextKey(activeSpread.categorySlugs);

      const activeTraditionForReading: TraditionId =
        effectiveConfig.interpretationDisplayMode === 'additional_only'
          ? effectiveConfig.standaloneTraditionId ?? 'jungian_lens'
          : effectiveConfig.baseInterpretationSystem;

      const synthesisSnapshots = effectiveConfig.interpretationSystemMode === 'comparison'
        ? await (async () => {
            const [arcanaSynthesis, rwsSynthesis] = await Promise.all([
              synthesizeReading(finalCards, { traditionId: 'arcana_editorial', contextKey: mappedContext, spreadName: activeSpread.name, question: question.trim() || undefined }),
              synthesizeReading(finalCards, { traditionId: 'rws', contextKey: mappedContext, spreadName: activeSpread.name, question: question.trim() || undefined }),
            ]);
            return {
              ...(arcanaSynthesis ? { arcana_editorial: arcanaSynthesis } : {}),
              ...(rwsSynthesis ? { rws: rwsSynthesis } : {}),
            };
          })()
        : undefined;

      const synthesisSnapshot = synthesisSnapshots?.arcana_editorial ?? (
        effectiveConfig.interpretationDisplayMode === 'additional_only'
          ? effectiveConfig.standaloneTraditionId
            ? await synthesizeReading(finalCards, {
                traditionId: effectiveConfig.standaloneTraditionId,
                contextKey: mappedContext,
                spreadName: activeSpread.name,
                question: question.trim() || undefined,
              })
            : undefined
          : await synthesizeReading(finalCards, {
              traditionId: effectiveConfig.baseInterpretationSystem,
              additionalTraditions: effectiveConfig.interpretationDisplayMode === 'comparison' ? effectiveConfig.enabledAdditionalTraditions : [],
              contextKey: mappedContext,
              spreadName: activeSpread.name,
              question: question.trim() || undefined,
            })
      );

      const record: ReadingRecord = {
        id: crypto.randomUUID(),
        kind: 'spread',
        spreadId: activeSpread.id,
        spreadVersion: activeSpread.version,
        spreadName: activeSpread.name,
        selectedPeriod: chosenPeriod,
        traditionId: activeTraditionForReading,
        interpretationConfig: effectiveConfig,
        question: question.trim() || undefined,
        cards: finalCards,
        synthesisSnapshot,
        synthesisSnapshots,
        note: '',
        tags: [...activeSpread.categorySlugs],
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        syncStatus: syncEnabled ? 'pending' : 'local-only',
      };
      setSavedReading(record);
      await onSaveReading(record);
      completionTimerRef.current = window.setTimeout(() => {
        completionTimerRef.current = null;
        setIsCompleting(false);
        setStage('result');
      }, delayMs);
    } catch {
      setIsCompleting(false);
      setSessionError(true);
    }
  };

  const handleDrawNextCard = async () => {
    if (!activeSpread || isCompleting) return;
    const nextIdx = drawnCards.length;
    if (nextIdx >= activeSpread.positions.length) return;
    const position = activeSpread.positions[nextIdx];
    const picked = deckPool[nextIdx];
    if (!picked) return;

    setSessionError(false);
    try {
      const snapshots = await buildCardInterpretationSnapshots(
        picked.card,
        picked.orientation,
        effectiveConfig,
        position.key,
        activeSpread.categorySlugs
      );

      const entry: DrawnCardRecord = {
        positionId: position.id,
        positionKey: position.key,
        positionName: position.name,
        positionDescription: position.description,
        cardId: picked.card.id,
        cardName: picked.card.name,
        orientation: picked.orientation,
        revealOrder: nextIdx + 1,
        interpretationSnapshot: snapshots.interpretationSnapshot,
        interpretationSnapshots: snapshots.interpretationSnapshots,
        interpretationStatuses: snapshots.interpretationStatuses,
      };

      const nextDrawn = [...drawnCards, entry];
      setDrawnCards(nextDrawn);

      if (nextDrawn.length === activeSpread.positions.length) {
        await finalizeReading(nextDrawn);
      }
    } catch {
      setSessionError(true);
    }
  };

  const handleRevealAllRemaining = async () => {
    if (!activeSpread || isCompleting) return;
    setSessionError(false);
    try {
      const nextDrawn = [...drawnCards];
      for (let idx = nextDrawn.length; idx < activeSpread.positions.length; idx += 1) {
        const position = activeSpread.positions[idx];
        const picked = deckPool[idx];
        if (!picked) break;
        const snapshots = await buildCardInterpretationSnapshots(
          picked.card,
          picked.orientation,
          effectiveConfig,
          position.key,
          activeSpread.categorySlugs
        );
        nextDrawn.push({
          positionId: position.id,
          positionKey: position.key,
          positionName: position.name,
          positionDescription: position.description,
          cardId: picked.card.id,
          cardName: picked.card.name,
          orientation: picked.orientation,
          revealOrder: idx + 1,
          interpretationSnapshot: snapshots.interpretationSnapshot,
          interpretationSnapshots: snapshots.interpretationSnapshots,
          interpretationStatuses: snapshots.interpretationStatuses,
        });
      }
      setDrawnCards(nextDrawn);
      await finalizeReading(nextDrawn);
    } catch {
      setSessionError(true);
    }
  };

  const handleSaveJournalDetails = async () => {
    if (!savedReading) return;
    const parsedTags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated: ReadingRecord = {
      ...savedReading,
      note: note.trim(),
      tags: parsedTags.length > 0 ? parsedTags : savedReading.tags,
      updatedAt: new Date().toISOString(),
      revision: savedReading.revision + 1,
      syncStatus: syncEnabled ? 'pending' : 'local-only',
    };
    setSavedReading(updated);
    await onSaveReading(updated);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2500);
  };

  if (stage === 'detail' && activeSpread) {
    const spreadV4 = spreadCatalogState.data?.v4ById[activeSpread.id];
    const supportedOptions: (SpreadPeriod | SpreadContext)[] = [
      ...activeSpread.supportedPeriods,
      ...activeSpread.supportedContexts,
    ];

    return (
      <div
        ref={swipeBack.containerRef}
        key="detail"
        {...swipeBack.containerProps}
        className="animate-view-up mx-auto max-w-3xl touch-pan-y"
      >
        <div style={swipeBack.dragStyle} className="space-y-6">
        <button
          type="button"
          onClick={handleStageBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.common.back}</span>
        </button>

        <div className="space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0]">
              <span>
                {activeSpread.cardCount} {t.common.cardsCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.common.version} {activeSpread.version}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.spreads.scenarioLabel}</span>
            </div>
            <h1 className="font-display mt-2 text-3xl font-semibold text-[#F5F1F5]">
              {pickLocalized(activeSpread.name, locale)}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">
              {pickLocalized(activeSpread.shortDescription, locale)}
            </p>
          </div>

          <div className="space-y-2 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.spreads.purposeHeading}
            </h2>
            <p className="text-sm leading-relaxed text-[#C9C5D0]">
              {pickLocalized(activeSpread.purpose, locale)}
            </p>
          </div>

          {/* Supported periods/contexts ONLY — never showing unsupported ones */}
          {supportedOptions.length > 0 && (
            <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.spreads.choosePeriodHeading}
              </h2>
              <div className="flex flex-wrap gap-2">
                {supportedOptions.map((opt) => {
                  const selected = chosenPeriod === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setChosenPeriod(opt)}
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                        selected
                          ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                          : 'border-[#77718D]/35 bg-[#303044] text-[#F5F1F5] hover:border-[#D2B982]/60'
                      }`}
                    >
                      {t.periods[opt]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Positions Schema */}
          <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.spreads.positionsHeading}
            </h2>
            <ol className="space-y-2.5">
              {activeSpread.positions.map((pos, i) => (
                <li
                  key={pos.id}
                  className="rounded-xl border border-[#77718D]/20 bg-[#303044]/60 px-4 py-3"
                >
                  <p className="text-sm font-semibold text-[#F5F1F5] tabular-nums">
                    {i + 1}. {pickLocalized(pos.name, locale)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#C9C5D0]">{pickLocalized(pos.description, locale)}</p>
                </li>
              ))}
            </ol>
          </div>

          {spreadV4 && spreadV4.relationships.length > 0 && (
            <div className="space-y-2.5 border-t border-[#77718D]/20 pt-5">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.spreads.positionsRelationsTitle}
              </h2>
              <div className="space-y-2">
                {spreadV4.relationships.map((rel) => {
                  const fromPos = spreadV4.positions.find((p) => p.id === rel.fromPositionId);
                  const toPos = spreadV4.positions.find((p) => p.id === rel.toPositionId);
                  return (
                    <div
                      key={rel.id}
                      className="rounded-xl border border-[#D2B982]/20 bg-[#171923]/60 px-4 py-3 text-xs"
                    >
                      <p className="font-semibold text-[#D2B982]">
                        {fromPos ? resolveText(fromPos.name, locale).text : rel.fromPositionId} →{' '}
                        {toPos ? resolveText(toPos.name, locale).text : rel.toPositionId}
                      </p>
                      <p className="mt-1 text-[#C9C5D0]">
                        {resolveText(rel.description, locale).text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.spreads.methodHeading}
            </h2>
            <p className="text-sm text-[#C9C5D0]">{pickLocalized(activeSpread.methodology, locale)}</p>
            {spreadV4 && (
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55 p-3 text-xs text-[#C9C5D0]">
                <span className="font-semibold text-[#F5F1F5]">{t.spreads.limitationsTitle}: </span>
                {resolveText(spreadV4.limitations, locale).text}
              </div>
            )}
            {showProvenance && (
              <p className="text-xs text-[#AAA5B8]">{activeSpread.sourceAttribution}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-[#77718D]/20 pt-5">
            <label htmlFor="spread-question" className="block text-sm font-medium text-[#F5F1F5]">
              {t.spreads.questionLabel}
            </label>
            <input
              id="spread-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.spreads.questionPlaceholder}
              className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-4 py-3 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
            />
          </div>

          {isStartingSession && <KnowledgeLoadingNotice locale={locale} compact />}
          {sessionError && (
            <KnowledgeErrorNotice locale={locale} compact onRetry={beginDrawSession} />
          )}

          <button
            type="button"
            disabled={isStartingSession}
            onClick={beginDrawSession}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#D2B982] px-6 py-3 text-base font-semibold text-[#171923] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {t.spreads.startReading}
          </button>
        </div>
        </div>
      </div>
    );
  }

  if (stage === 'draw' && activeSpread) {
    const nextPos = activeSpread.positions[drawnCards.length];
    return (
      <div
        ref={swipeBack.containerRef}
        key="draw"
        {...swipeBack.containerProps}
        className="animate-view-up mx-auto max-w-4xl touch-pan-y"
      >
        <div style={swipeBack.dragStyle} className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleStageBack}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.common.back}</span>
          </button>
          <span className="text-xs font-medium text-[#D2B982] tabular-nums">
            {drawnCards.length} / {activeSpread.positions.length}
          </span>
        </div>

        <div className="rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-semibold text-[#F5F1F5] sm:text-3xl">
            {pickLocalized(activeSpread.name, locale)}
          </h1>
          {nextPos && (
            <p className="mt-2 text-sm text-[#C9C5D0]">
              {t.spreads.tapCardPrompt}:{' '}
              <span className="font-semibold text-[#F5F1F5]">
                {drawnCards.length + 1}. {pickLocalized(nextPos.name, locale)}
              </span>
            </p>
          )}

          {/* Progress slots */}
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {activeSpread.positions.map((pos, idx) => {
              const drawn = drawnCards[idx];
              const card = drawn ? catalogState.data?.cardsById[drawn.cardId] : undefined;
              const isNext = idx === drawnCards.length;

              return (
                <div
                  key={pos.id}
                  className={`flex flex-col items-center rounded-xl border p-3 text-center ${
                    isNext
                      ? 'border-[#D2B982] bg-[#303044]/70'
                      : 'border-[#77718D]/20 bg-[#171923]/60'
                  }`}
                >
                  {card && drawn ? (
                    <TarotCardArt
                      card={card}
                      locale={locale}
                      orientation={drawn.orientation}
                      size="sm"
                    />
                  ) : (
                    <TarotCardArt
                      locale={locale}
                      faceDown
                      size="sm"
                      onClick={isNext && !isCompleting ? handleDrawNextCard : undefined}
                    />
                  )}
                  <p className="mt-2.5 text-xs font-semibold text-[#F5F1F5] tabular-nums">
                    {idx + 1}. {pickLocalized(pos.name, locale)}
                  </p>
                </div>
              );
            })}
          </div>

          {sessionError && (
            <KnowledgeErrorNotice
              locale={locale}
              compact
              onRetry={() => setSessionError(false)}
              className="mt-6"
            />
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isCompleting}
              onClick={handleDrawNextCard}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#D2B982] px-6 py-3 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {t.spreads.drawNextCard}
            </button>
            <button
              type="button"
              disabled={isCompleting}
              onClick={handleRevealAllRemaining}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#77718D]/35 bg-[#303044] px-5 py-3 text-sm font-medium text-[#F5F1F5] hover:border-[#D2B982]/60 disabled:opacity-60"
            >
              {t.spreads.revealAll}
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  if (stage === 'result' && activeSpread && savedReading) {
    return (
      <div
        ref={swipeBack.containerRef}
        key="result"
        {...swipeBack.containerProps}
        className="animate-view-up mx-auto max-w-4xl touch-pan-y"
      >
        <div style={swipeBack.dragStyle} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleStageBack}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.spreads.title}</span>
          </button>
          <span className="text-xs font-medium text-[#D2B982]">{t.spreads.readingComplete}</span>
        </div>

        <div className="space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0]">
              {savedReading.selectedPeriod && <span>{t.periods[savedReading.selectedPeriod]}</span>}
              {savedReading.selectedPeriod && <span aria-hidden="true">·</span>}
              <span>
                {t.common.version} {savedReading.spreadVersion}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {savedReading.syncStatus === 'pending' ? t.common.pendingSync : t.common.localOnly}
              </span>
            </div>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
              {pickLocalized(activeSpread.name, locale)}
            </h1>
            {savedReading.question && (
              <p className="mt-2 text-sm italic text-[#C9C5D0]">«{savedReading.question}»</p>
            )}
          </div>

          <div className="space-y-4">
            {catalogState.status === 'error' && !catalogState.data && (
              <KnowledgeErrorNotice locale={locale} compact onRetry={catalogState.retry} />
            )}
            {catalogState.status === 'loading' && !catalogState.data && (
              <KnowledgeLoadingNotice locale={locale} compact />
            )}
            {savedReading.cards.map((item) => {
              const card = catalogState.data?.cardsById[item.cardId];
              if (!card) return null;
              return (
                <div
                  key={item.positionId}
                  className="flex flex-col gap-4 rounded-2xl border border-[#77718D]/20 bg-[#171923]/65 p-5 sm:flex-row"
                >
                  <TarotCardArt
                    card={card}
                    locale={locale}
                    orientation={item.orientation}
                    size="sm"
                    className="mx-auto shrink-0 sm:mx-0"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
                      <span>
                        {item.revealOrder}. {pickLocalized(item.positionName, locale)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#D2B982]">
                        {item.orientation === 'upright' ? t.common.upright : t.common.reversed}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
                      {pickLocalized(card.name, locale)}
                    </h2>
                    <p className="text-xs text-[#AAA5B8]">{pickLocalized(item.positionDescription, locale)}</p>
                    <CardInterpretationBlocks
                      locale={locale}
                      config={sanitizeInterpretationConfig(
                        savedReading.interpretationConfig ?? effectiveConfig,
                        { showAdditionalTraditions }
                      )}
                      orientation={item.orientation}
                      card={card}
                      cardId={item.cardId}
                      savedRecord={item}
                      isHistoricalSnapshot={Boolean(item.interpretationSnapshots)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {savedReading.synthesisSnapshots ? (
            <ReadingComparisonSynthesisPanel
              cards={savedReading.cards}
              synthesisSnapshots={savedReading.synthesisSnapshots}
              interpretationConfig={sanitizeInterpretationConfig(savedReading.interpretationConfig ?? effectiveConfig, { showAdditionalTraditions })}
              contextKey={resolveReadingContextKey(savedReading.tags)}
              locale={locale}
            />
          ) : (
            <ReadingSynthesisPanel
              cards={savedReading.cards}
              synthesis={savedReading.synthesisSnapshot}
              interpretationConfig={sanitizeInterpretationConfig(savedReading.interpretationConfig ?? effectiveConfig, { showAdditionalTraditions })}
              contextKey={resolveReadingContextKey(savedReading.tags)}
              locale={locale}
            />
          )}

          {/* Journal note & tags */}
          <div className="space-y-4 rounded-2xl border border-[#77718D]/20 bg-[#303044]/60 p-5">
            <div>
              <label htmlFor="result-note" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.noteLabel}
              </label>
              <textarea
                id="result-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.spreads.notePlaceholder}
                className="mt-2 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="result-tags" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.tagsLabel}
              </label>
              <input
                id="result-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder={t.spreads.tagsPlaceholder}
                className="mt-2 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSaveJournalDetails}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-4 py-2 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90"
              >
                {noteSaved ? <Check className="h-4 w-4" /> : null}
                <span>{noteSaved ? t.spreads.savedFeedback : t.spreads.saveNote}</span>
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/35 bg-[#222438] px-4 py-2 text-sm font-medium text-[#F5F1F5] hover:border-[#D2B982]/60"
              >
                <span>{t.spreads.goToHistory}</span>
                <ArrowRight className="h-4 w-4 text-[#D2B982]" />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Catalog view
  const periodsList: ('all' | SpreadPeriod | SpreadContext)[] = [
    'all',
    'week',
    'month',
    'year',
    'situation',
  ];

  return (
    <div key="catalog" className="animate-view-up space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
            {t.spreads.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C9C5D0]">
            {t.spreads.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenSolar}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D2B982]/45 bg-[#222438] px-4 py-2 text-sm font-medium text-[#D2B982] transition-colors hover:bg-[#D2B982] hover:text-[#171923]"
          >
            <Sun className="h-4 w-4" />
            <span>{t.spreads.openSolar}</span>
          </button>
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/35 bg-[#222438] px-4 py-2 text-sm font-medium text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60"
          >
            <BookOpen className="h-4 w-4 text-[#D2B982]" />
            <span>{t.spreads.openEncyclopedia}</span>
          </button>
        </div>
      </div>

      {/* Independent Dimensions Filter Panel */}
      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.spreads.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
          />
        </div>

        {/* Category filter */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#C9C5D0]">{t.spreads.categoryFilter}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
                selectedCategory === 'all'
                  ? 'bg-[#D2B982] text-[#171923]'
                  : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              {t.common.all}
            </button>
            {SPREAD_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
                  selectedCategory === cat.slug
                    ? 'bg-[#D2B982] text-[#171923]'
                    : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
                }`}
              >
                {pickLocalized(cat.name, locale)}
              </button>
            ))}
          </div>
        </div>

        {/* Period/context independent filter */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#C9C5D0]">{t.spreads.periodFilter}</p>
          <div className="flex flex-wrap gap-2">
            {periodsList.map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setSelectedPeriodFilter(period)}
                className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
                  selectedPeriodFilter === period
                    ? 'bg-[#D2B982] text-[#171923]'
                    : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
                }`}
              >
                {period === 'all' ? t.common.all : t.periods[period]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Spreads Grid */}
      {spreadCatalogState.status === 'loading' ? (
        <KnowledgeLoadingNotice locale={locale} />
      ) : spreadCatalogState.status === 'error' ? (
        <KnowledgeErrorNotice locale={locale} onRetry={spreadCatalogState.retry} />
      ) : filteredSpreads.length === 0 ? (
        <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-8 text-center">
          <p className="text-sm text-[#C9C5D0]">{t.common.noResults}</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setSelectedPeriodFilter('all');
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[#D2B982]/50 px-4 py-2 text-xs font-medium text-[#D2B982]"
          >
            {t.common.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSpreads.map((spread) => {
            const categoryNames = spread.categorySlugs
              .map((slug) => {
                const found = SPREAD_CATEGORIES.find((c) => c.slug === slug);
                return found ? pickLocalized(found.name, locale) : undefined;
              })
              .filter(Boolean)
              .join(' / ');

            const periodNames = [...spread.supportedPeriods, ...spread.supportedContexts]
              .map((p) => t.periods[p])
              .join(' · ');

            return (
              <button
                key={spread.id}
                type="button"
                onClick={() => openSpreadDetail(spread)}
                className="flex flex-col justify-between rounded-2xl border border-[#77718D]/25 bg-[#303044] p-5 text-left transition-colors hover:border-[#D2B982]/55 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
              >
                <div>
                  <p className="text-xs text-[#C9C5D0]">
                    {categoryNames} · {spread.cardCount} {t.common.cardsCount}
                  </p>
                  <h2 className="font-display mt-2 text-2xl font-semibold text-[#F5F1F5]">
                    {pickLocalized(spread.name, locale)}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">
                    {pickLocalized(spread.shortDescription, locale)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#77718D]/20 pt-3.5 text-xs text-[#AAA5B8]">
                  <span className="truncate">{periodNames}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D2B982]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
