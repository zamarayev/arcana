import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { getCardsCatalogCache, loadAllCards } from '../data/cards';
import { SOLAR_METHOD_CONFIG } from '../data/spreads';
import {
  buildCardInterpretationSnapshots,
  shuffleCards,
  type ShuffledDrawItem,
} from '../domain/deck';
import { computeSolarCycle, daysInMonth, formatIsoDateShort } from '../domain/solar';
import { synthesizeReading } from '../domain/synthesis';
import type {
  DrawnCardRecord,
  Feb29Policy,
  InterpretationConfigSnapshot,
  Locale,
  ReadingRecord,
  UserSettings,
} from '../domain/types';
import type { TraditionId } from '../domain/types/knowledge';
import { sanitizeInterpretationConfig } from '../domain/interpretationVisibility';
import { getMonthsList, pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import { useShowAdditionalTraditions } from '../components/InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from '../components/KnowledgeStateNotice';
import { ReadingSynthesisPanel } from '../components/ReadingSynthesisPanel';
import { ReadingComparisonSynthesisPanel } from '../components/ReadingComparisonSynthesisPanel';
import { TarotCardArt } from '../components/TarotCardArt';
import { MEDIA_ASSETS } from '../data/media';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';
import { useSwipeBack } from '../hooks/useSwipeBack';

interface SolarViewProps {
  locale: Locale;
  settings: UserSettings;
  preferredTradition?: TraditionId;
  interpretationConfig?: InterpretationConfigSnapshot;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onSaveReading: (reading: ReadingRecord) => Promise<void>;
  onBack: () => void;
}

const SOLAR_IMAGE_URL = MEDIA_ASSETS.solarWheelEmblem;

export const SolarView: React.FC<SolarViewProps> = ({
  locale,
  settings,
  preferredTradition = 'arcana_editorial',
  interpretationConfig,
  onUpdateSettings,
  onSaveReading,
  onBack,
}) => {
  const t = UI_COPY[locale];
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
  const monthsList = useMemo(() => getMonthsList(locale), [locale]);

  const [birthMonth, setBirthMonth] = useState<number>(settings.birthMonth ?? 5);
  const [birthDay, setBirthDay] = useState<number>(settings.birthDay ?? 15);
  const [feb29Policy, setFeb29Policy] = useState<Feb29Policy>(settings.feb29Policy ?? 'march-1');
  const [imgError, setImgError] = useState(false);

  const [stage, setStage] = useState<'setup' | 'draw' | 'result'>('setup');
  const catalogState = useAsyncCachedResource(
    getCardsCatalogCache(),
    stage === 'draw' || stage === 'result'
  );
  const [deckPool, setDeckPool] = useState<ShuffledDrawItem[]>([]);
  const [drawnCards, setDrawnCards] = useState<DrawnCardRecord[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [justDrawnPositionId, setJustDrawnPositionId] = useState<string | null>(null);
  const [isStartingSolar, setIsStartingSolar] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [solarError, setSolarError] = useState(false);
  const [savedRecord, setSavedRecord] = useState<ReadingRecord | null>(null);
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const completionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (completionTimerRef.current !== null) {
        window.clearTimeout(completionTimerRef.current);
      }
    };
  }, []);

  const maxDayForMonth = daysInMonth(2024, birthMonth); // Allow 29 for Feb
  const effectiveDay = Math.min(birthDay, maxDayForMonth);

  const now = new Date();
  const localDayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const solarCycle = useMemo(() => {
    const [y, m, d] = localDayKey.split('-').map(Number);
    return computeSolarCycle(birthMonth, effectiveDay, new Date(y, m - 1, d), feb29Policy);
  }, [birthMonth, effectiveDay, localDayKey, feb29Policy]);

  const allSolarPositions = useMemo(() => {
    const central = {
      position: SOLAR_METHOD_CONFIG.centralPosition,
      dateRangeLabel: `${formatIsoDateShort(solarCycle.cycleStart, locale)} — ${formatIsoDateShort(
        solarCycle.cycleEnd,
        locale
      )}`,
    };
    const monthly = SOLAR_METHOD_CONFIG.monthPositions.map((pos, idx) => {
      const m = solarCycle.months[idx];
      return {
        position: pos,
        dateRangeLabel: `${formatIsoDateShort(m.startDate, locale)} — ${formatIsoDateShort(
          m.endDate,
          locale
        )}`,
      };
    });
    return [central, ...monthly];
  }, [solarCycle, locale]);

  const clearCompletionTimer = () => {
    if (completionTimerRef.current !== null) {
      window.clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }
  };

  const handleBack = useCallback(() => {
    clearCompletionTimer();
    setIsCompleting(false);
    onBack();
  }, [onBack]);

  const swipeBack = useSwipeBack({
    enabled: true,
    onBack: handleBack,
    resetKey: stage,
  });

  const handleStartSolar = async () => {
    if (isStartingSolar) return;
    clearCompletionTimer();
    setIsStartingSolar(true);
    setSolarError(false);
    try {
      await onUpdateSettings({
        ...settings,
        birthMonth,
        birthDay: effectiveDay,
        feb29Policy,
      });
      const allCards = await loadAllCards();
      const pool = shuffleCards(
        allCards,
        settings.allowReversedCards && SOLAR_METHOD_CONFIG.allowReversed
      );
      setDeckPool(pool);
      setDrawnCards([]);
      setSelectedIndex(0);
      setJustDrawnPositionId(null);
      setIsCompleting(false);
      setSavedRecord(null);
      setNote('');
      setNoteSaved(false);
      setStage('draw');
    } catch {
      setSolarError(true);
    } finally {
      setIsStartingSolar(false);
    }
  };

  const finalizeSolar = async (cardsList: DrawnCardRecord[], delayMs = 720) => {
    if (isCompleting) return;
    clearCompletionTimer();
    setIsCompleting(true);
    setSolarError(false);
    try {
      const now = new Date().toISOString();
      const activeTraditionForReading: TraditionId =
        effectiveConfig.interpretationDisplayMode === 'additional_only'
          ? effectiveConfig.standaloneTraditionId ?? 'jungian_lens'
          : effectiveConfig.baseInterpretationSystem;

      const synthesisSnapshots = effectiveConfig.interpretationSystemMode === 'comparison'
        ? await (async () => {
            const [arcanaSynthesis, rwsSynthesis] = await Promise.all([
              synthesizeReading(cardsList, { traditionId: 'arcana_editorial', contextKey: 'general', spreadName: SOLAR_METHOD_CONFIG.name }),
              synthesizeReading(cardsList, { traditionId: 'rws', contextKey: 'general', spreadName: SOLAR_METHOD_CONFIG.name }),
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
            ? await synthesizeReading(cardsList, {
                traditionId: effectiveConfig.standaloneTraditionId,
                contextKey: 'general',
                spreadName: SOLAR_METHOD_CONFIG.name,
              })
            : undefined
          : await synthesizeReading(cardsList, {
              traditionId: effectiveConfig.baseInterpretationSystem,
              additionalTraditions: effectiveConfig.interpretationDisplayMode === 'comparison' ? effectiveConfig.enabledAdditionalTraditions : [],
              contextKey: 'general',
              spreadName: SOLAR_METHOD_CONFIG.name,
            })
      );

      const record: ReadingRecord = {
        id: crypto.randomUUID(),
        kind: 'solar',
        spreadId: SOLAR_METHOD_CONFIG.id,
        spreadVersion: SOLAR_METHOD_CONFIG.version,
        spreadName: SOLAR_METHOD_CONFIG.name,
        selectedPeriod: 'solar',
        traditionId: activeTraditionForReading,
        interpretationConfig: effectiveConfig,
        cards: cardsList,
        synthesisSnapshot,
        synthesisSnapshots,
        note: '',
        tags: ['solar'],
        isFavorite: false,
        solarCycle,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        syncStatus: settings.syncEnabled ? 'pending' : 'local-only',
      };
      setSavedRecord(record);
      await onSaveReading(record);
      completionTimerRef.current = window.setTimeout(() => {
        completionTimerRef.current = null;
        setIsCompleting(false);
        setStage('result');
      }, delayMs);
    } catch {
      setIsCompleting(false);
      setSolarError(true);
    }
  };

  const drawNextSolarCard = async () => {
    if (isCompleting) return;
    const idx = drawnCards.length;
    if (idx >= allSolarPositions.length) return;
    const { position, dateRangeLabel } = allSolarPositions[idx];
    const picked = deckPool[idx];
    if (!picked) return;

    setSolarError(false);
    try {
      const snapshots = await buildCardInterpretationSnapshots(
        picked.card,
        picked.orientation,
        effectiveConfig,
        position.key
      );

      const entry: DrawnCardRecord = {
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
        dateRangeLabel,
      };

      const next = [...drawnCards, entry];
      setJustDrawnPositionId(entry.positionId);
      setDrawnCards(next);
      setSelectedIndex(idx);
      if (next.length === allSolarPositions.length) {
        await finalizeSolar(next);
      }
    } catch {
      setSolarError(true);
    }
  };

  const revealRemainingSolar = async () => {
    if (isCompleting) return;
    setSolarError(false);
    try {
      const next = [...drawnCards];
      for (let idx = next.length; idx < allSolarPositions.length; idx += 1) {
        const { position, dateRangeLabel } = allSolarPositions[idx];
        const picked = deckPool[idx];
        if (!picked) break;
        const snapshots = await buildCardInterpretationSnapshots(
          picked.card,
          picked.orientation,
          effectiveConfig,
          position.key
        );
        next.push({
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
          dateRangeLabel,
        });
      }
      setJustDrawnPositionId(next[0]?.positionId ?? null);
      setDrawnCards(next);
      setSelectedIndex(0);
      await finalizeSolar(next);
    } catch {
      setSolarError(true);
    }
  };

  const handleSaveSolarNote = async () => {
    if (!savedRecord) return;
    const updated: ReadingRecord = {
      ...savedRecord,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
      revision: savedRecord.revision + 1,
      syncStatus: settings.syncEnabled ? 'pending' : 'local-only',
    };
    setSavedRecord(updated);
    await onSaveReading(updated);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2500);
  };

  const activeDrawn = drawnCards[selectedIndex];
  const activeCard = activeDrawn ? catalogState.data?.cardsById[activeDrawn.cardId] : undefined;

  return (
    <div
      ref={swipeBack.containerRef}
      {...swipeBack.containerProps}
      className="mx-auto max-w-5xl touch-pan-y"
    >
      <div style={swipeBack.dragStyle} className="space-y-6">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </button>

      {stage === 'setup' && (
        <div key="setup" className="animate-view-up space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="space-y-3 md:col-span-8">
              <p className="text-xs font-medium text-[#D2B982]">
                {SOLAR_METHOD_CONFIG.version} · 13 {t.common.cardsCount}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
                {t.solar.title}
              </h1>
              <p className="text-sm leading-relaxed text-[#C9C5D0]">{t.solar.subtitle}</p>
              <p className="rounded-xl border border-[#77718D]/25 bg-[#171923]/60 p-3.5 text-xs leading-relaxed text-[#C9C5D0]">
                {pickLocalized(SOLAR_METHOD_CONFIG.disclaimer, locale)}
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#D2B982]/30 bg-[#171923] md:col-span-4">
              {!imgError ? (
                <img
                  src={SOLAR_IMAGE_URL}
                  alt="ARCANA Solar Wheel"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-[#222438] to-[#171923]">
                  <span className="font-display text-2xl text-[#D2B982]">13</span>
                </div>
              )}
            </div>
          </div>

          {/* Birth Month & Day selector */}
          <div className="space-y-4 border-t border-[#77718D]/20 pt-6">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.solar.birthDateTitle}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="solar-month" className="block text-xs font-medium text-[#C9C5D0]">
                  {t.solar.monthLabel}
                </label>
                <select
                  id="solar-month"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-3 text-sm text-[#F5F1F5] focus:border-[#D2B982] focus:outline-none"
                >
                  {monthsList.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="solar-day" className="block text-xs font-medium text-[#C9C5D0]">
                  {t.solar.dayLabel}
                </label>
                <select
                  id="solar-day"
                  value={effectiveDay}
                  onChange={(e) => setBirthDay(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-3 text-sm text-[#F5F1F5] tabular-nums focus:border-[#D2B982] focus:outline-none"
                >
                  {Array.from({ length: maxDayForMonth }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {birthMonth === 2 && effectiveDay === 29 && (
              <div className="space-y-2 rounded-xl border border-[#D2B982]/30 bg-[#303044]/60 p-4">
                <p className="text-xs font-medium text-[#D2B982]">{t.solar.feb29PolicyLabel}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFeb29Policy('march-1')}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                      feb29Policy === 'march-1'
                        ? 'bg-[#D2B982] text-[#171923]'
                        : 'bg-[#171923] text-[#C9C5D0]'
                    }`}
                  >
                    {t.solar.feb29March1}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeb29Policy('feb-28')}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                      feb29Policy === 'feb-28'
                        ? 'bg-[#D2B982] text-[#171923]'
                        : 'bg-[#171923] text-[#C9C5D0]'
                    }`}
                  >
                    {t.solar.feb29Feb28}
                  </button>
                </div>
              </div>
            )}

            {/* Preview computed cycle */}
            <div className="rounded-xl border border-[#77718D]/25 bg-[#171923]/70 p-4">
              <p className="text-xs text-[#C9C5D0]">{t.solar.cycleRange}</p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#D2B982] tabular-nums">
                {formatIsoDateShort(solarCycle.cycleStart, locale)} —{' '}
                {formatIsoDateShort(solarCycle.cycleEnd, locale)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#C9C5D0] tabular-nums sm:grid-cols-3 md:grid-cols-4">
                {solarCycle.months.map((m) => (
                  <div
                    key={m.monthIndex}
                    className="rounded-lg border border-[#77718D]/20 bg-[#222438]/70 px-2.5 py-2"
                  >
                    <span className="font-semibold text-[#F5F1F5]">
                      {t.solar.monthShort} {m.monthIndex}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#C9C5D0]">
                      {formatIsoDateShort(m.startDate, locale)} –{' '}
                      {formatIsoDateShort(m.endDate, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {isStartingSolar && <KnowledgeLoadingNotice locale={locale} compact />}
          {solarError && (
            <KnowledgeErrorNotice locale={locale} compact onRetry={handleStartSolar} />
          )}

          <button
            type="button"
            disabled={isStartingSolar}
            onClick={handleStartSolar}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#D2B982] px-6 py-3 text-base font-semibold text-[#171923] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {t.solar.startSolar}
          </button>
        </div>
      )}

      {(stage === 'draw' || stage === 'result') && (
        <div key="solar-board" className="animate-view-up space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#D2B982] tabular-nums">
                {formatIsoDateShort(solarCycle.cycleStart, locale)} —{' '}
                {formatIsoDateShort(solarCycle.cycleEnd, locale)} · {drawnCards.length} / 13
              </p>
              <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
                {t.solar.title}
              </h1>
            </div>
            {stage === 'result' && (
              <span className="text-xs font-medium text-[#D2B982]">{t.solar.solarSaved}</span>
            )}
          </div>

          {stage === 'draw' && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isCompleting}
                onClick={drawNextSolarCard}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity disabled:opacity-60"
              >
                {t.solar.drawRemaining} ({drawnCards.length + 1}/13)
              </button>
              <button
                type="button"
                disabled={isCompleting}
                onClick={revealRemainingSolar}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#77718D]/35 bg-[#303044] px-4 py-2.5 text-sm font-medium text-[#F5F1F5] transition-opacity disabled:opacity-60"
              >
                {t.solar.revealSolarAll}
              </button>
            </div>
          )}

          {/* Switcher between Central Theme + 12 Personal Months */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
            {allSolarPositions.map((item, idx) => {
              const drawn = drawnCards[idx];
              const isSelected = selectedIndex === idx;
              return (
                <button
                  key={item.position.id}
                  type="button"
                  disabled={!drawn}
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                    isSelected && drawn
                      ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                      : drawn
                        ? 'border-[#77718D]/35 bg-[#303044] text-[#F5F1F5] hover:border-[#D2B982]/60'
                        : 'cursor-not-allowed border-[#77718D]/20 bg-[#171923]/55 text-[#9D97B0]'
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {idx === 0 ? t.solar.centralTheme : `${t.solar.monthShort} ${idx}`}
                  </span>
                  <span
                    className={`mt-0.5 line-clamp-1 text-[11px] tabular-nums ${
                      isSelected && drawn ? 'text-[#171923]' : drawn ? 'text-[#C9C5D0]' : 'text-[#9D97B0]'
                    }`}
                  >
                    {item.dateRangeLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {solarError && (
            <KnowledgeErrorNotice
              locale={locale}
              compact
              onRetry={() => setSolarError(false)}
            />
          )}

          {/* Focused card detail */}
          {activeDrawn ? (
            !activeCard ? (
              catalogState.status === 'error' ? (
                <KnowledgeErrorNotice locale={locale} onRetry={catalogState.retry} />
              ) : (
                <KnowledgeLoadingNotice locale={locale} />
              )
            ) : (
              <div
                key={activeDrawn.positionId}
                className="animate-view-up flex flex-col items-center gap-6 rounded-2xl border border-[#77718D]/25 bg-[#171923]/70 p-6 sm:flex-row sm:items-start"
              >
                <TarotCardArt
                  key={activeDrawn.positionId}
                  card={activeCard}
                  locale={locale}
                  orientation={activeDrawn.orientation}
                  revealOnMount={justDrawnPositionId === activeDrawn.positionId}
                  size="md"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
                    <span>{pickLocalized(activeDrawn.positionName, locale)}</span>
                    {activeDrawn.dateRangeLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeDrawn.dateRangeLabel}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D2B982]">
                      {activeDrawn.orientation === 'upright' ? t.common.upright : t.common.reversed}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
                    {pickLocalized(activeCard.name, locale)}
                  </h2>
                  <p className="text-xs text-[#AAA5B8]">
                    {pickLocalized(activeDrawn.positionDescription, locale)}
                  </p>
                  <CardInterpretationBlocks
                    locale={locale}
                    config={sanitizeInterpretationConfig(
                      savedRecord?.interpretationConfig ?? effectiveConfig,
                      { showAdditionalTraditions }
                    )}
                    orientation={activeDrawn.orientation}
                    card={activeCard}
                    cardId={activeDrawn.cardId}
                    savedRecord={activeDrawn}
                    isHistoricalSnapshot={Boolean(activeDrawn.interpretationSnapshots)}
                  />
                </div>
              </div>
            )
          ) : (
            <div className="flex justify-center py-6">
              <TarotCardArt
                locale={locale}
                faceDown
                size="md"
                onClick={isCompleting ? undefined : drawNextSolarCard}
              />
            </div>
          )}

          {stage === 'result' && (
            {savedRecord?.synthesisSnapshots ? (
              <ReadingComparisonSynthesisPanel
                cards={drawnCards}
                synthesisSnapshots={savedRecord.synthesisSnapshots}
                interpretationConfig={sanitizeInterpretationConfig(savedRecord.interpretationConfig ?? effectiveConfig, { showAdditionalTraditions })}
                contextKey="general"
                locale={locale}
              />
            ) : (
              <ReadingSynthesisPanel
                cards={drawnCards}
                synthesis={savedRecord?.synthesisSnapshot}
                interpretationConfig={sanitizeInterpretationConfig(savedRecord?.interpretationConfig ?? effectiveConfig, { showAdditionalTraditions })}
                contextKey="general"
                locale={locale}
              />
            )}
          )}

          {stage === 'result' && (
            <div className="space-y-3 rounded-2xl border border-[#77718D]/20 bg-[#303044]/60 p-5">
              <label htmlFor="solar-note" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.noteLabel}
              </label>
              <textarea
                id="solar-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.spreads.notePlaceholder}
                className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveSolarNote}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-4 py-2 text-sm font-semibold text-[#171923]"
              >
                {noteSaved ? <Check className="h-4 w-4" /> : null}
                <span>{noteSaved ? t.spreads.savedFeedback : t.spreads.saveNote}</span>
              </button>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
