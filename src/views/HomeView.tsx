import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Sparkles, Sun } from 'lucide-react';
import type { Locale, ReadingRecord } from '../domain/types';
import { getIntlLocale, pickLocalized, UI_COPY } from '../i18n/translations';
import { TarotCardArt } from '../components/TarotCardArt';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from '../components/KnowledgeStateNotice';
import { getCardsCatalogCache } from '../data/cards';
import { MEDIA_ASSETS } from '../data/media';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';

interface HomeViewProps {
  locale: Locale;
  displayName: string;
  readings: ReadingRecord[];
  todayDailyReading?: ReadingRecord;
  onOpenDaily: () => void;
  onOpenCatalog: () => void;
  onOpenSolar: () => void;
  onOpenEncyclopedia: () => void;
  onOpenReadingDetail: (reading: ReadingRecord) => void;
  onOpenHistory: () => void;
}

const HERO_IMAGE_URL = MEDIA_ASSETS.heroArcanaAltar;

export const HomeView: React.FC<HomeViewProps> = ({
  locale,
  displayName,
  readings,
  todayDailyReading,
  onOpenDaily,
  onOpenCatalog,
  onOpenSolar,
  onOpenEncyclopedia,
  onOpenReadingDetail,
  onOpenHistory,
}) => {
  const t = UI_COPY[locale];
  const [heroError, setHeroError] = useState(false);
  const dailyOpenTimerRef = useRef<number | null>(null);
  const recentReadings = readings.slice(0, 3);

  useEffect(() => {
    return () => {
      if (dailyOpenTimerRef.current !== null) {
        window.clearTimeout(dailyOpenTimerRef.current);
      }
    };
  }, []);

  const handleDailyCardClick = () => {
    if (dailyOpenTimerRef.current !== null) {
      window.clearTimeout(dailyOpenTimerRef.current);
      dailyOpenTimerRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onOpenDaily();
      return;
    }

    dailyOpenTimerRef.current = window.setTimeout(() => {
      dailyOpenTimerRef.current = null;
      onOpenDaily();
    }, 550);
  };

  const greetingHeading = displayName.trim()
    ? `${displayName.trim()} — ${t.home.greeting.toLowerCase()}`
    : t.home.greeting;

  const hasTodayDailyCard = Boolean(todayDailyReading?.cards[0]);
  const catalogState = useAsyncCachedResource(getCardsCatalogCache(), hasTodayDailyCard);
  const todayCard = todayDailyReading?.cards[0]
    ? catalogState.data?.cardsById[todayDailyReading.cards[0].cardId]
    : undefined;

  return (
    <div className="space-y-10">
      {/* Hero & Standalone Daily Ritual Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl border border-[#77718D]/25 bg-[#222438] lg:col-span-7">
          {!heroError ? (
            <img
              src={HERO_IMAGE_URL}
              alt="ARCANA Tarot Altar"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#222438] via-[#1B1D2E] to-[#171923]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#171923] via-[#171923]/80 to-[#171923]/25" />
          <div className="relative z-10 p-5 pt-24 sm:p-8 sm:pt-28">
            <h1 className="font-display text-3xl leading-tight font-semibold text-[#F5F1F5] sm:text-4xl">
              {greetingHeading}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#C9C5D0] sm:text-base">
              {t.home.subtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenDaily}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#F5F1F5]"
              >
                <Sparkles className="h-4 w-4" />
                <span>{todayDailyReading ? t.home.dailyViewResult : t.home.dailyCta}</span>
              </button>
              <button
                type="button"
                onClick={onOpenCatalog}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/40 bg-[#171923]/85 px-4 py-2.5 text-sm font-medium text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
              >
                <span>{t.home.catalogTitle}</span>
                <ArrowRight className="h-4 w-4 text-[#D2B982]" />
              </button>
            </div>
          </div>
        </div>

        {/* Standalone Daily Quick Reading Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#77718D]/25 bg-[#303044]/70 p-5 sm:p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#D2B982]">{t.daily.todayLabel}</p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#F5F1F5]">
              {t.home.dailyTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">{t.home.dailyDesc}</p>
          </div>

          {todayDailyReading && todayDailyReading.cards[0] ? (
            <div className="mt-5 flex items-center gap-4 border-t border-[#77718D]/25 pt-5">
              {todayCard ? (
                <TarotCardArt
                  card={todayCard}
                  locale={locale}
                  orientation={todayDailyReading.cards[0].orientation}
                  size="sm"
                  onClick={handleDailyCardClick}
                />
              ) : null}
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs text-[#C9C5D0]">{t.home.dailyDoneToday}</p>
                <p className="font-display text-xl font-semibold text-[#F5F1F5]">
                  {todayCard
                    ? pickLocalized(todayCard.name, locale)
                    : pickLocalized(todayDailyReading.cards[0].cardName, locale)}
                </p>
                {!todayCard && catalogState.status === 'loading' && (
                  <KnowledgeLoadingNotice locale={locale} compact />
                )}
                {!todayCard && catalogState.status === 'error' && (
                  <KnowledgeErrorNotice locale={locale} compact onRetry={catalogState.retry} />
                )}
                <p className="line-clamp-3 text-xs leading-relaxed text-[#C9C5D0]">
                  {pickLocalized(todayDailyReading.cards[0].interpretationSnapshot, locale)}
                </p>
                <button
                  type="button"
                  onClick={onOpenDaily}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#D2B982] hover:underline"
                >
                  <span>{t.home.dailyViewResult}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-start gap-4 border-t border-[#77718D]/25 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs leading-relaxed text-[#C9C5D0]">
                {t.daily.subtitle}
              </div>
              <button
                type="button"
                onClick={onOpenDaily}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[#D2B982]/50 bg-[#222438] px-4 py-2 text-sm font-medium text-[#D2B982] transition-colors hover:bg-[#D2B982] hover:text-[#171923] focus-visible:outline-2 focus-visible:outline-[#D2B982]"
              >
                {t.daily.drawButton}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Quick Access Navigation Cards (Catalog, Solar, 78-Card Encyclopedia) */}
      <section aria-labelledby="quick-access-heading">
        <h2
          id="quick-access-heading"
          className="font-display mb-4 text-2xl font-semibold text-[#F5F1F5]"
        >
          {t.home.quickAccess}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={onOpenCatalog}
            className="flex flex-col items-start justify-between rounded-2xl border border-[#77718D]/25 bg-[#303044] p-5 text-left transition-colors hover:border-[#D2B982]/55 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
          >
            <Compass className="h-6 w-6 text-[#D2B982]" />
            <div className="mt-4">
              <h3 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.home.catalogTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#C9C5D0]">{t.home.catalogDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSolar}
            className="flex flex-col items-start justify-between rounded-2xl border border-[#77718D]/25 bg-[#303044] p-5 text-left transition-colors hover:border-[#D2B982]/55 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
          >
            <Sun className="h-6 w-6 text-[#D2B982]" />
            <div className="mt-4">
              <h3 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.home.solarTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#C9C5D0]">{t.home.solarDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="flex flex-col items-start justify-between rounded-2xl border border-[#77718D]/25 bg-[#303044] p-5 text-left transition-colors hover:border-[#D2B982]/55 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
          >
            <BookOpen className="h-6 w-6 text-[#D2B982]" />
            <div className="mt-4">
              <h3 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.home.encyclopediaTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#C9C5D0]">
                {t.home.encyclopediaDesc}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recent Readings */}
      <section aria-labelledby="recent-readings-heading">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2
            id="recent-readings-heading"
            className="font-display text-2xl font-semibold text-[#F5F1F5]"
          >
            {t.home.recentReadings}
          </h2>
          {readings.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[40px] text-sm font-medium text-[#D2B982] hover:underline"
            >
              {t.home.viewAllHistory}
            </button>
          )}
        </div>

        {recentReadings.length === 0 ? (
          <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-6 text-sm text-[#C9C5D0]">
            {t.home.emptyHistory}
          </div>
        ) : (
          <div className="divide-y divide-[#77718D]/20 rounded-2xl border border-[#77718D]/25 bg-[#222438]">
            {recentReadings.map((reading) => {
              const dateText = new Intl.DateTimeFormat(getIntlLocale(locale), {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(reading.createdAt));

              const syncLabel =
                reading.syncStatus === 'pending' ? t.common.pendingSync : t.common.localOnly;

              return (
                <button
                  key={reading.id}
                  type="button"
                  onClick={() => onOpenReadingDetail(reading)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-[#303044]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9C5D0] tabular-nums">
                      <span>{dateText}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {reading.cards.length} {t.common.cardsCount}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{syncLabel}</span>
                    </div>
                    <p className="mt-1 truncate text-base font-medium text-[#F5F1F5]">
                      {pickLocalized(reading.spreadName, locale)}
                    </p>
                    {reading.question && (
                      <p className="mt-0.5 truncate text-xs text-[#C9C5D0]">{reading.question}</p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D2B982]" />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
