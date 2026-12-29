import React, { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, Download, Search, Trash2 } from 'lucide-react';
import { getTradition, resolveText } from '../adapters/knowledgeAdapter';
import { getCardsCatalogCache } from '../data/cards';
import { resolveReadingContextKey } from '../domain/synthesis';
import type { Locale, ReadingRecord } from '../domain/types';
import type { TraditionId } from '../domain/types/knowledge';
import { getIntlLocale, pickLocalized, UI_COPY } from '../i18n/translations';
import { CardInterpretationBlocks } from '../components/CardInterpretationBlocks';
import { KnowledgeErrorNotice } from '../components/KnowledgeStateNotice';
import { ReadingSynthesisPanel } from '../components/ReadingSynthesisPanel';
import { ReadingComparisonSynthesisPanel } from '../components/ReadingComparisonSynthesisPanel';
import { TarotCardArt } from '../components/TarotCardArt';
import { Modal } from '../components/Modal';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';
import { useSwipeBack } from '../hooks/useSwipeBack';

interface HistoryViewProps {
  locale: Locale;
  readings: ReadingRecord[];
  selectedReading: ReadingRecord | null;
  onSelectReading: (reading: ReadingRecord | null) => void;
  onUpdateReading: (reading: ReadingRecord) => Promise<void>;
  onDeleteReading: (reading: ReadingRecord) => Promise<void>;
}

type HistoryFilter = 'all' | 'favorites' | 'daily' | 'solar';

export const HistoryView: React.FC<HistoryViewProps> = ({
  locale,
  readings,
  selectedReading,
  onSelectReading,
  onUpdateReading,
  onDeleteReading,
}) => {
  const t = UI_COPY[locale];

  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [search, setSearch] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<ReadingRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const catalogState = useAsyncCachedResource(getCardsCatalogCache(), Boolean(selectedReading));

  const handleBackToList = useCallback(() => {
    setConfirmDeleteTarget(null);
    onSelectReading(null);
  }, [onSelectReading]);

  const swipeBack = useSwipeBack({
    enabled: Boolean(selectedReading),
    onBack: handleBackToList,
    resetKey: selectedReading?.id ?? null,
  });

  const openDetail = (reading: ReadingRecord) => {
    onSelectReading(reading);
    setEditingId(reading.id);
    setEditNote(reading.note);
    setEditTags(reading.tags.join(', '));
    setSavedToast(false);
  };

  React.useEffect(() => {
    if (selectedReading && selectedReading.id !== editingId) {
      setEditingId(selectedReading.id);
      setEditNote(selectedReading.note);
      setEditTags(selectedReading.tags.join(', '));
      setSavedToast(false);
    }
  }, [selectedReading, editingId]);

  const filteredReadings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return readings.filter((r) => {
      if (filter === 'favorites' && !r.isFavorite) return false;
      if (filter === 'daily' && r.kind !== 'daily') return false;
      if (filter === 'solar' && r.kind !== 'solar') return false;
      if (!q) return true;
      return (
        pickLocalized(r.spreadName, locale).toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        (r.question && r.question.toLowerCase().includes(q)) ||
        r.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        r.cards.some((c) => pickLocalized(c.cardName, locale).toLowerCase().includes(q))
      );
    });
  }, [readings, filter, search, locale]);

  const handleSaveChanges = async () => {
    if (!selectedReading) return;
    const parsedTags = editTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated: ReadingRecord = {
      ...selectedReading,
      note: editNote.trim(),
      tags: parsedTags,
      updatedAt: new Date().toISOString(),
      revision: selectedReading.revision + 1,
    };
    await onUpdateReading(updated);
    onSelectReading(updated);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleToggleFavorite = async (reading: ReadingRecord) => {
    const updated: ReadingRecord = {
      ...reading,
      isFavorite: !reading.isFavorite,
      updatedAt: new Date().toISOString(),
      revision: reading.revision + 1,
    };
    await onUpdateReading(updated);
    if (selectedReading?.id === reading.id) {
      onSelectReading(updated);
    }
  };

  const handleExportSingle = (reading: ReadingRecord) => {
    const blob = new Blob([JSON.stringify(reading, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arcana-reading-${reading.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(getIntlLocale(locale), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));

  const deleteConfirmModal = (
    <Modal
      open={Boolean(confirmDeleteTarget)}
      title={t.history.deleteConfirmTitle}
      position="top"
      onClose={() => {
        if (!isDeleting) setConfirmDeleteTarget(null);
      }}
    >
      <p className="text-sm leading-relaxed text-[#C9C5D0]">{t.history.deleteConfirmDesc}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => setConfirmDeleteTarget(null)}
          className="min-h-[44px] rounded-xl border border-[#77718D]/35 bg-[#303044] px-4 py-2 text-sm font-medium text-[#F5F1F5] disabled:opacity-60"
        >
          {t.common.cancel}
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={async () => {
            if (!confirmDeleteTarget || isDeleting) return;
            const target = confirmDeleteTarget;
            setIsDeleting(true);
            try {
              await onDeleteReading(target);
              setConfirmDeleteTarget(null);
              if (selectedReading?.id === target.id) {
                onSelectReading(null);
              }
            } finally {
              setIsDeleting(false);
            }
          }}
          className="min-h-[44px] rounded-xl bg-[#B8A6A0] px-4 py-2 text-sm font-semibold text-[#171923] disabled:opacity-60"
        >
          {t.common.delete}
        </button>
      </div>
    </Modal>
  );

  if (selectedReading) {
    const syncText =
      selectedReading.syncStatus === 'pending'
        ? t.common.pendingSync
        : selectedReading.syncStatus === 'synced'
          ? t.common.synced
          : t.common.localOnly;

    return (
      <div
        ref={swipeBack.containerRef}
        {...swipeBack.containerProps}
        className="mx-auto max-w-4xl touch-pan-y"
      >
        <div style={swipeBack.dragStyle} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToList}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.history.title}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleFavorite(selectedReading)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                selectedReading.isFavorite
                  ? 'border-[#D2B982] bg-[#D2B982]/15 text-[#D2B982]'
                  : 'border-[#77718D]/35 bg-[#222438] text-[#C9C5D0]'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>{selectedReading.isFavorite ? t.common.favorited : t.common.favorite}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportSingle(selectedReading)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#77718D]/35 bg-[#222438] px-3 py-2 text-xs font-medium text-[#F5F1F5] hover:border-[#D2B982]/60"
            >
              <Download className="h-4 w-4 text-[#D2B982]" />
              <span>{t.history.exportSingle}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmDeleteTarget(selectedReading)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#B8A6A0]/40 bg-[#222438] px-3 py-2 text-xs font-medium text-[#B8A6A0] hover:bg-[#B8A6A0]/15"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t.common.delete}</span>
            </button>
          </div>
        </div>

        <div className="space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
              <span>{formatDate(selectedReading.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {t.history.snapshotNotice} {selectedReading.spreadVersion}
              </span>
              {selectedReading.interpretationConfig ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedReading.interpretationConfig.interpretationDisplayMode ===
                      'additional_only' &&
                    selectedReading.interpretationConfig.standaloneTraditionId
                      ? resolveText(
                          getTradition(
                            selectedReading.interpretationConfig.standaloneTraditionId
                          )?.name,
                          locale
                        ).text
                      : resolveText(
                          getTradition(
                            selectedReading.interpretationConfig.baseInterpretationSystem
                          )?.name,
                          locale
                        ).text}
                  </span>
                </>
              ) : selectedReading.traditionId ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {getTradition(selectedReading.traditionId as TraditionId)
                      ? resolveText(
                          getTradition(selectedReading.traditionId as TraditionId)?.name,
                          locale
                        ).text
                      : selectedReading.traditionId}
                  </span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="text-[#D2B982]">{syncText}</span>
            </div>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
              {pickLocalized(selectedReading.spreadName, locale)}
            </h1>
            {selectedReading.question && (
              <p className="mt-2 text-sm italic text-[#C9C5D0]">«{selectedReading.question}»</p>
            )}
          </div>

          <div className="space-y-4">
            {catalogState.status === 'error' && (
              <KnowledgeErrorNotice locale={locale} compact onRetry={catalogState.retry} />
            )}
            {selectedReading.cards.map((item) => {
              const card = catalogState.data?.cardsById[item.cardId];
              return (
                <div
                  key={`${item.positionId}-${item.revealOrder}`}
                  className="flex flex-col gap-4 rounded-2xl border border-[#77718D]/20 bg-[#171923]/65 p-5 sm:flex-row"
                >
                  {card ? (
                    <TarotCardArt
                      card={card}
                      locale={locale}
                      orientation={item.orientation}
                      size="sm"
                      className="mx-auto shrink-0 sm:mx-0"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
                      <span>
                        {item.revealOrder}. {pickLocalized(item.positionName, locale)}
                      </span>
                      {item.dateRangeLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.dateRangeLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#D2B982]">
                        {item.orientation === 'upright' ? t.common.upright : t.common.reversed}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
                      {pickLocalized(item.cardName, locale)}
                    </h2>
                    <CardInterpretationBlocks
                      locale={locale}
                      config={selectedReading.interpretationConfig}
                      orientation={item.orientation}
                      card={card}
                      cardId={item.cardId}
                      savedRecord={item}
                      isHistoricalSnapshot
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {selectedReading.synthesisSnapshots ? (
            <ReadingComparisonSynthesisPanel
              cards={selectedReading.cards}
              synthesisSnapshots={selectedReading.synthesisSnapshots}
              interpretationConfig={selectedReading.interpretationConfig}
              contextKey={resolveReadingContextKey(selectedReading.tags)}
              locale={locale}
              isHistoricalSnapshot
            />
          ) : (
            <ReadingSynthesisPanel
              cards={selectedReading.cards}
              synthesis={selectedReading.synthesisSnapshot}
              interpretationConfig={selectedReading.interpretationConfig}
              contextKey={resolveReadingContextKey(selectedReading.tags)}
              locale={locale}
              isHistoricalSnapshot
            />
          )}

          {/* Edit note and tags */}
          <div className="space-y-4 rounded-2xl border border-[#77718D]/20 bg-[#303044]/60 p-5">
            <div>
              <label htmlFor="history-note" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.noteLabel}
              </label>
              <textarea
                id="history-note"
                rows={4}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder={t.spreads.notePlaceholder}
                className="mt-2 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="history-tags" className="block text-sm font-medium text-[#F5F1F5]">
                {t.spreads.tagsLabel}
              </label>
              <input
                id="history-tags"
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder={t.spreads.tagsPlaceholder}
                className="mt-2 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveChanges}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90"
            >
              {savedToast ? <Check className="h-4 w-4" /> : null}
              <span>{savedToast ? t.spreads.savedFeedback : t.common.save}</span>
            </button>
          </div>
        </div>

        {deleteConfirmModal}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
          {t.history.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#C9C5D0]">{t.history.subtitle}</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: t.history.filterAll },
              { id: 'favorites', label: t.history.filterFavorites },
              { id: 'daily', label: t.history.filterDaily },
              { id: 'solar', label: t.history.filterSolar },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
                filter === item.id
                  ? 'bg-[#D2B982] text-[#171923]'
                  : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filteredReadings.length === 0 ? (
        <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-8 text-center text-sm text-[#C9C5D0]">
          {t.history.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReadings.map((reading) => {
            const syncLabel =
              reading.syncStatus === 'pending' ? t.common.pendingSync : t.common.localOnly;

            return (
              <div
                key={reading.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#77718D]/25 bg-[#303044] p-5 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => openDetail(reading)}
                  className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#D2B982]"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
                    <span>{formatDate(reading.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {reading.cards.length} {t.common.cardsCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D2B982]">{syncLabel}</span>
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#F5F1F5]">
                    {pickLocalized(reading.spreadName, locale)}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-[#C9C5D0]">
                    {reading.note || reading.question || t.history.noNote}
                  </p>
                  {reading.tags.length > 0 && (
                    <p className="mt-2 text-xs text-[#AAA5B8]">
                      {reading.tags.join(' · ')}
                    </p>
                  )}
                </button>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(reading)}
                    aria-label={t.common.favorite}
                    className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                      reading.isFavorite
                        ? 'border-[#D2B982] bg-[#D2B982]/15 text-[#D2B982]'
                        : 'border-[#77718D]/30 bg-[#222438] text-[#C9C5D0] hover:text-[#F5F1F5]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(reading)}
                    className="min-h-[44px] rounded-xl border border-[#77718D]/30 bg-[#222438] px-4 py-2 text-xs font-medium text-[#F5F1F5] hover:border-[#D2B982]/60"
                  >
                    {t.common.open}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteTarget(reading)}
                    aria-label={t.common.delete}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#B8A6A0]/40 bg-[#222438] px-3 py-2 text-xs font-medium text-[#B8A6A0] transition-colors hover:bg-[#B8A6A0]/15 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t.common.delete}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteConfirmModal}
    </div>
  );
};
