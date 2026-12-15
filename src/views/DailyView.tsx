import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, RotateCcw } from 'lucide-react';
import { getCardsCatalogCache, loadAllCards } from '../data/cards';
import { DAILY_READING_CONFIG } from '../data/spreads';
import { buildCardInterpretationSnapshots, shuffleCards } from '../domain/deck';
import type {
  DailyCategorySlug,
  InterpretationConfigSnapshot,
  Locale,
  ReadingRecord,
} from '../domain/types';
import type { TraditionId } from '../domain/types/knowledge';
import { sanitizeInterpretationConfig } from '../domain/interpretationVisibility';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import { useShowAdditionalTraditions } from '../components/InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from '../components/KnowledgeStateNotice';
import { TarotCardArt } from '../components/TarotCardArt';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';
import { useSwipeBack } from '../hooks/useSwipeBack';

interface DailyViewProps {
  locale: Locale;
  allowReversed: boolean;
  preferredTradition?: TraditionId;
  interpretationConfig?: InterpretationConfigSnapshot;
  localDate?: string;
  todayReadings?: ReadingRecord[];
  syncEnabled: boolean;
  onSaveReading: (reading: ReadingRecord) => Promise<void>;
  onBack: () => void;
}

const DAILY_CATEGORIES: DailyCategorySlug[] = [
  'general',
  'love',
  'finance',
  'career',
  'family',
  'self_discovery',
  'friendship',
  'creativity',
  'wellbeing',
  'spirituality',
  'choices',
];

export const DailyView: React.FC<DailyViewProps> = ({
  locale,
  allowReversed,
  preferredTradition = 'arcana_editorial',
  interpretationConfig,
  localDate,
  todayReadings = [],
  syncEnabled,
  onSaveReading,
  onBack,
}) => {
  const t = UI_COPY[locale];
  const showAdditionalTraditions = useShowAdditionalTraditions();
  const swipeBack = useSwipeBack({ enabled: true, onBack });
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
  const [selectedCategory, setSelectedCategory] = useState<DailyCategorySlug>('general');

  const readingsByCategory = useMemo(() => {
    const map = new Map<DailyCategorySlug, ReadingRecord>();
    for (const r of todayReadings) {
      const cat = r.dailyCategory ?? 'general';
      if (!map.has(cat)) {
        map.set(cat, r);
      }
    }
    return map;
  }, [todayReadings]);

  const currentStoredReading = readingsByCategory.get(selectedCategory);
  const [localOverrides, setLocalOverrides] = useState<Partial<Record<DailyCategorySlug, ReadingRecord>>>({});
  const activeReading = localOverrides[selectedCategory] ?? currentStoredReading;

  const catalogState = useAsyncCachedResource(getCardsCatalogCache());
  const [justDrawnId, setJustDrawnId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawError, setDrawError] = useState(false);
  const [note, setNote] = useState(activeReading?.note ?? '');
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    setNote(activeReading?.note ?? '');
    setNoteSaved(false);
  }, [selectedCategory, activeReading?.id, activeReading?.note]);

  const resolvedLocalDate = useMemo(() => {
    if (localDate) return localDate;
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, [localDate]);

  const handleDrawDaily = async () => {
    if (isDrawing) return;
    setIsDrawing(true);
    setDrawError(false);

    try {
      const allCards = await loadAllCards();
      const [drawn] = shuffleCards(allCards, allowReversed && DAILY_READING_CONFIG.allowReversed);
      const pos = DAILY_READING_CONFIG.positions[0];
      const now = new Date().toISOString();
      const categoryLabel = UI_COPY.ru.daily.categories[selectedCategory];
      const categoryLabelUk = UI_COPY.uk.daily.categories[selectedCategory];
      const categoryLabelEn = UI_COPY.en.daily.categories[selectedCategory];

      const activeTraditionId: TraditionId =
        effectiveConfig.interpretationDisplayMode === 'additional_only' &&
        effectiveConfig.standaloneTraditionId
          ? effectiveConfig.standaloneTraditionId
          : effectiveConfig.baseInterpretationSystem;

      const snapshots = await buildCardInterpretationSnapshots(
        drawn.card,
        drawn.orientation,
        effectiveConfig,
        selectedCategory
      );

      const record: ReadingRecord = {
        id: crypto.randomUUID(),
        kind: 'daily',
        spreadId: DAILY_READING_CONFIG.id,
        spreadVersion: DAILY_READING_CONFIG.version,
        spreadName: {
          ru: `${DAILY_READING_CONFIG.name.ru} — ${categoryLabel}`,
          uk: `${DAILY_READING_CONFIG.name.uk} — ${categoryLabelUk}`,
          en: `${DAILY_READING_CONFIG.name.en ?? 'Daily Card'} — ${categoryLabelEn}`,
        },
        dailyCategory: selectedCategory,
        localDate: resolvedLocalDate,
        traditionId: activeTraditionId,
        interpretationConfig: effectiveConfig,
        cards: [
          {
            positionId: pos.id,
            positionKey: selectedCategory,
            positionName: {
              ru: categoryLabel,
              uk: categoryLabelUk,
              en: categoryLabelEn,
            },
            positionDescription: pos.description,
            cardId: drawn.card.id,
            cardName: drawn.card.name,
            orientation: drawn.orientation,
            revealOrder: 1,
            interpretationSnapshot: snapshots.interpretationSnapshot,
            interpretationSnapshots: snapshots.interpretationSnapshots,
            interpretationStatuses: snapshots.interpretationStatuses,
          },
        ],
        note: '',
        tags: ['daily', selectedCategory],
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        syncStatus: syncEnabled ? 'pending' : 'local-only',
      };
      setJustDrawnId(record.id);
      setLocalOverrides((prev) => ({ ...prev, [selectedCategory]: record }));
      setNote('');
      setNoteSaved(false);
      await onSaveReading(record);
    } catch {
      setDrawError(true);
    } finally {
      setIsDrawing(false);
    }
  };

  const handleSaveNote = async () => {
    if (!activeReading) return;
    const updated: ReadingRecord = {
      ...activeReading,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
      revision: activeReading.revision + 1,
      syncStatus: syncEnabled ? 'pending' : 'local-only',
    };
    setLocalOverrides((prev) => ({ ...prev, [selectedCategory]: updated }));
    await onSaveReading(updated);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2500);
  };

  const handleToggleFavorite = async () => {
    if (!activeReading) return;
    const updated: ReadingRecord = {
      ...activeReading,
      isFavorite: !activeReading.isFavorite,
      updatedAt: new Date().toISOString(),
      revision: activeReading.revision + 1,
      syncStatus: syncEnabled ? 'pending' : 'local-only',
    };
    setLocalOverrides((prev) => ({ ...prev, [selectedCategory]: updated }));
    await onSaveReading(updated);
  };

  const drawnCardRecord = activeReading?.cards[0];
  const card = drawnCardRecord
    ? catalogState.data?.cardsById[drawnCardRecord.cardId]
    : undefined;

  return (
    <div
      ref={swipeBack.containerRef}
      {...swipeBack.containerProps}
      className="mx-auto max-w-3xl touch-pan-y"
    >
      <div style={swipeBack.dragStyle} className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] transition-colors hover:text-[#F5F1F5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </button>

      <div className="rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#D2B982]">
              {DAILY_READING_CONFIG.version} · {resolvedLocalDate}
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
              {t.daily.title}
            </h1>
          </div>
          {activeReading && (
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                activeReading.isFavorite
                  ? 'border-[#D2B982] bg-[#D2B982]/15 text-[#D2B982]'
                  : 'border-[#77718D]/35 bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>{activeReading.isFavorite ? t.common.favorited : t.common.favorite}</span>
            </button>
          )}
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">{t.daily.subtitle}</p>

        {/* 11 Independent Daily Categories */}
        <div className="mt-5 space-y-2 border-t border-[#77718D]/20 pt-4">
          <p className="text-xs font-medium text-[#C9C5D0]">{t.daily.categoryTitle}</p>
          <div className="flex flex-wrap gap-2">
            {DAILY_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              const hasReading = Boolean(localOverrides[cat] ?? readingsByCategory.get(cat));
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors sm:min-h-[38px] sm:py-1.5 ${
                    isSelected
                      ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                      : hasReading
                        ? 'border-[#D2B982]/45 bg-[#303044] text-[#D2B982]'
                        : 'border-[#77718D]/25 bg-[#171923]/60 text-[#C9C5D0] hover:text-[#F5F1F5]'
                  }`}
                >
                  {t.daily.categories[cat]}
                </button>
              );
            })}
          </div>
          {selectedCategory === 'wellbeing' && (
            <p className="rounded-xl border border-[#B8A6A0]/35 bg-[#171923]/75 px-3.5 py-2.5 text-xs leading-relaxed text-[#B8A6A0]">
              {t.daily.wellbeingDisclaimer}
            </p>
          )}
        </div>

        {!activeReading || !drawnCardRecord ? (
          <div className="animate-view-up mt-6 flex flex-col items-center gap-6 rounded-2xl border border-[#77718D]/20 bg-[#171923]/60 p-8 text-center">
            <TarotCardArt
              locale={locale}
              faceDown
              size="lg"
              onClick={isDrawing ? undefined : handleDrawDaily}
            />
            <p className="max-w-md text-sm text-[#C9C5D0]">
              {pickLocalized(DAILY_READING_CONFIG.instruction, locale)}
            </p>
            {isDrawing && <KnowledgeLoadingNotice locale={locale} compact className="w-full max-w-md" />}
            {drawError && (
              <KnowledgeErrorNotice
                locale={locale}
                compact
                onRetry={handleDrawDaily}
                className="w-full max-w-md text-left"
              />
            )}
            <button
              type="button"
              disabled={isDrawing}
              onClick={handleDrawDaily}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#D2B982] px-6 py-3 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {t.daily.drawButton} · {t.daily.categories[selectedCategory]}
            </button>
          </div>
        ) : !card ? (
          <div className="mt-6">
            {catalogState.status === 'error' ? (
              <KnowledgeErrorNotice locale={locale} onRetry={catalogState.retry} />
            ) : (
              <KnowledgeLoadingNotice locale={locale} />
            )}
          </div>
        ) : (
          <div key={activeReading.id} className="animate-view-up mt-6 space-y-6">
            <div className="flex flex-col items-center gap-6 rounded-2xl border border-[#77718D]/20 bg-[#171923]/60 p-6 sm:flex-row sm:items-start">
              <TarotCardArt
                key={activeReading.id}
                card={card}
                locale={locale}
                orientation={drawnCardRecord.orientation}
                revealOnMount={justDrawnId === activeReading.id}
                size="lg"
                className="shrink-0"
              />
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0]">
                    <span>{pickLocalized(drawnCardRecord.positionName, locale)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D2B982]">
                      {drawnCardRecord.orientation === 'upright'
                        ? t.common.upright
                        : t.common.reversed}
                    </span>
                  </div>
                  <h2 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
                    {pickLocalized(card.name, locale)}
                  </h2>
                  <p className="mt-1 text-xs text-[#C9C5D0]">
                    {(drawnCardRecord.orientation === 'reversed'
                      ? (card.reversedKeywords[locale] ?? card.reversedKeywords.ru)
                      : (card.keywords[locale] ?? card.keywords.ru)
                    ).join(' · ')}
                  </p>
                </div>

                {(() => {
                  const activeCardConfig = showAdditionalTraditions
                    ? (activeReading.interpretationConfig ?? effectiveConfig)
                    : sanitizeInterpretationConfig(
                        activeReading.interpretationConfig ?? effectiveConfig,
                        { showAdditionalTraditions }
                      );
                  const canUseSavedDailySnapshot =
                    Boolean(drawnCardRecord.interpretationSnapshots) &&
                    (showAdditionalTraditions ||
                      (!activeReading.interpretationConfig ||
                        (activeReading.interpretationConfig.interpretationDisplayMode === 'primary' &&
                          activeReading.interpretationConfig.enabledAdditionalTraditions.length === 0)));

                  return (
                    <>
                      <CardInterpretationBlocks
                        locale={locale}
                        config={activeCardConfig}
                        orientation={drawnCardRecord.orientation}
                        card={card}
                        cardId={drawnCardRecord.cardId}
                        contextKey={selectedCategory}
                        savedRecord={drawnCardRecord}
                        isHistoricalSnapshot={canUseSavedDailySnapshot}
                      />

                      {activeCardConfig.interpretationDisplayMode !== 'additional_only' &&
                        activeCardConfig.baseInterpretationSystem === 'arcana_editorial' && (
                          <div className="border-t border-[#77718D]/20 pt-3 text-xs leading-relaxed text-[#C9C5D0]">
                            <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.symbolism}: </span>
                            {pickLocalized(card.symbolism, locale)}
                          </div>
                        )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Personal note */}
            <div className="space-y-3 rounded-2xl border border-[#77718D]/20 bg-[#303044]/60 p-5">
              <label htmlFor="daily-note" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.noteLabel}
              </label>
              <textarea
                id="daily-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.spreads.notePlaceholder}
                className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-4 py-2 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90"
                >
                  {noteSaved ? <Check className="h-4 w-4" /> : null}
                  <span>{noteSaved ? t.spreads.savedFeedback : t.spreads.saveNote}</span>
                </button>
                <button
                  type="button"
                  disabled={isDrawing}
                  onClick={handleDrawDaily}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/35 bg-[#222438] px-4 py-2 text-xs font-medium text-[#C9C5D0] hover:text-[#F5F1F5] disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.daily.newPractice}</span>
                </button>
              </div>
              {drawError && (
                <KnowledgeErrorNotice locale={locale} compact onRetry={handleDrawDaily} />
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
