import React, { useState } from 'react';
import { ArrowLeft, Bookmark, Check, RotateCcw } from 'lucide-react';
import { ALL_CARDS, CARDS_BY_ID } from '../data/cards';
import { DAILY_READING_CONFIG } from '../data/spreads';
import { getCardInterpretation, shuffleCards } from '../domain/deck';
import type { Locale, ReadingRecord } from '../domain/types';
import { UI_COPY } from '../i18n/translations';
import { TarotCardArt } from '../components/TarotCardArt';

interface DailyViewProps {
  locale: Locale;
  allowReversed: boolean;
  todayReading?: ReadingRecord;
  syncEnabled: boolean;
  onSaveReading: (reading: ReadingRecord) => Promise<void>;
  onBack: () => void;
}

export const DailyView: React.FC<DailyViewProps> = ({
  locale,
  allowReversed,
  todayReading,
  syncEnabled,
  onSaveReading,
  onBack,
}) => {
  const t = UI_COPY[locale];
  const [activeReading, setActiveReading] = useState<ReadingRecord | undefined>(todayReading);
  const [justDrawnId, setJustDrawnId] = useState<string | null>(null);
  const [note, setNote] = useState(todayReading?.note ?? '');
  const [noteSaved, setNoteSaved] = useState(false);

  const handleDrawDaily = async () => {
    const [drawn] = shuffleCards(ALL_CARDS, allowReversed && DAILY_READING_CONFIG.allowReversed);
    const pos = DAILY_READING_CONFIG.positions[0];
    const now = new Date().toISOString();
    const record: ReadingRecord = {
      id: crypto.randomUUID(),
      kind: 'daily',
      spreadId: DAILY_READING_CONFIG.id,
      spreadVersion: DAILY_READING_CONFIG.version,
      spreadName: DAILY_READING_CONFIG.name,
      cards: [
        {
          positionId: pos.id,
          positionKey: pos.key,
          positionName: pos.name,
          positionDescription: pos.description,
          cardId: drawn.card.id,
          cardName: drawn.card.name,
          orientation: drawn.orientation,
          revealOrder: 1,
          interpretationSnapshot: getCardInterpretation(drawn.card, drawn.orientation, pos.key),
        },
      ],
      note: '',
      tags: ['daily'],
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: syncEnabled ? 'pending' : 'local-only',
    };
    setJustDrawnId(record.id);
    setActiveReading(record);
    setNote('');
    setNoteSaved(false);
    await onSaveReading(record);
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
    setActiveReading(updated);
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
    setActiveReading(updated);
    await onSaveReading(updated);
  };

  const drawnCardRecord = activeReading?.cards[0];
  const card = drawnCardRecord ? CARDS_BY_ID[drawnCardRecord.cardId] : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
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
              {DAILY_READING_CONFIG.version}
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

        {!activeReading || !card || !drawnCardRecord ? (
          <div className="animate-view-up mt-8 flex flex-col items-center gap-6 rounded-2xl border border-[#77718D]/20 bg-[#171923]/60 p-8 text-center">
            <TarotCardArt card={ALL_CARDS[0]} locale={locale} faceDown size="lg" onClick={handleDrawDaily} />
            <p className="max-w-md text-sm text-[#C9C5D0]">{DAILY_READING_CONFIG.instruction[locale]}</p>
            <button
              type="button"
              onClick={handleDrawDaily}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#D2B982] px-6 py-3 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90"
            >
              {t.daily.drawButton}
            </button>
          </div>
        ) : (
          <div key={activeReading.id} className="animate-view-up mt-8 space-y-6">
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
                    <span>{drawnCardRecord.positionName[locale]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D2B982]">
                      {drawnCardRecord.orientation === 'upright'
                        ? t.common.upright
                        : t.common.reversed}
                    </span>
                  </div>
                  <h2 className="font-display mt-1 text-3xl font-semibold text-[#F5F1F5]">
                    {card.name[locale]}
                  </h2>
                  <p className="mt-1 text-xs text-[#C9C5D0]">
                    {(drawnCardRecord.orientation === 'reversed'
                      ? card.reversedKeywords[locale]
                      : card.keywords[locale]
                    ).join(' · ')}
                  </p>
                </div>

                <p className="text-base leading-relaxed text-[#F5F1F5]">
                  {drawnCardRecord.interpretationSnapshot[locale]}
                </p>

                <div className="border-t border-[#77718D]/20 pt-3 text-xs leading-relaxed text-[#C9C5D0]">
                  <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.symbolism}: </span>
                  {card.symbolism[locale]}
                </div>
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
                className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-3.5 py-2.5 text-sm text-[#F5F1F5] placeholder-[#77718D] focus:border-[#D2B982] focus:outline-none"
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
                  onClick={handleDrawDaily}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/35 bg-[#222438] px-4 py-2 text-xs font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.daily.newPractice}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
