import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { ALL_CARDS } from '../data/cards';
import type { ArcanaType, Locale, TarotCard, TarotSuit } from '../domain/types';
import { resolveSwipeDirection, updateSwipeLock, type SwipeLock } from '../domain/swipe';
import { UI_COPY } from '../i18n/translations';
import { TarotCardArt } from '../components/TarotCardArt';

interface EncyclopediaViewProps {
  locale: Locale;
  onBack: () => void;
}

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({ locale, onBack }) => {
  const t = UI_COPY[locale];

  const [search, setSearch] = useState('');
  const [arcanaFilter, setArcanaFilter] = useState<'all' | ArcanaType>('all');
  const [suitFilter, setSuitFilter] = useState<'all' | TarotSuit>('all');
  const [selectedCard, setSelectedCard] = useState<TarotCard | null>(null);
  const [sphereOrientation, setSphereOrientation] = useState<'upright' | 'reversed'>('upright');
  const [openingState, setOpeningState] = useState<{ cardId: string; burst: number } | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [snapBack, setSnapBack] = useState(false);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const catalogScrollRef = useRef(0);
  const hadSelectedCardRef = useRef(false);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const closeCardDetail = useCallback(() => {
    setSnapBack(false);
    setDragOffsetX(0);
    setSelectedCard(null);
  }, []);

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
      if (detailRef.current) {
        detailRef.current.scrollTop = 0;
        let parent = detailRef.current.parentElement;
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
  }, [selectedCard]);

  useEffect(() => {
    if (!selectedCard) return;
    const el = detailRef.current;
    if (!el) return;

    const gesture = {
      active: false,
      mode: 'none' as 'none' | 'touch' | 'pointer',
      multiTouch: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      locked: 'none' as SwipeLock,
    };

    const canStartSwipe = (target: EventTarget | null) => {
      if (document.querySelector('[role="dialog"]')) return false;
      const node = target as HTMLElement | null;
      if (node?.closest('input, textarea, select, [data-no-swipe="true"]')) return false;
      return true;
    };

    const applyDrag = (dx: number) => {
      const clamped = Math.max(-96, Math.min(96, dx * 0.5));
      setSnapBack(false);
      setDragOffsetX(clamped);
    };

    const finishGesture = (dx: number, dy: number, allowFromCancel = false) => {
      const elapsedMs = Date.now() - gesture.startTime;
      const direction = resolveSwipeDirection({
        dx,
        dy,
        elapsedMs,
        locked: gesture.locked,
        allowFromCancel,
      });

      if (direction === 'prev' || direction === 'next') {
        closeCardDetail();
      } else {
        setSnapBack(true);
        setDragOffsetX(0);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        gesture.active = false;
        gesture.mode = 'none';
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (gesture.multiTouch || !canStartSwipe(e.target)) return;
      const tTouch = e.touches[0];
      gesture.active = true;
      gesture.mode = 'touch';
      gesture.startX = tTouch.clientX;
      gesture.startY = tTouch.clientY;
      gesture.lastX = tTouch.clientX;
      gesture.lastY = tTouch.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        if (gesture.active) {
          gesture.active = false;
          gesture.mode = 'none';
          setSnapBack(true);
          setDragOffsetX(0);
        }
        return;
      }
      if (gesture.multiTouch || !gesture.active || gesture.mode !== 'touch' || e.touches.length !== 1) {
        return;
      }
      const tTouch = e.touches[0];
      const dx = tTouch.clientX - gesture.startX;
      const dy = tTouch.clientY - gesture.startY;
      gesture.lastX = tTouch.clientX;
      gesture.lastY = tTouch.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 14) {
          suppressClickRef.current = true;
        }
        if (e.cancelable) e.preventDefault();
        applyDrag(dx);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        return;
      }
      if (!gesture.active || gesture.mode !== 'touch') return;
      gesture.active = false;
      gesture.mode = 'none';
      const tTouch = e.changedTouches[0];
      const dx = (tTouch ? tTouch.clientX : gesture.lastX) - gesture.startX;
      const dy = (tTouch ? tTouch.clientY : gesture.lastY) - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
    };

    const onTouchCancel = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (!gesture.active || gesture.mode !== 'touch') return;
      gesture.active = false;
      gesture.mode = 'none';
      const dx = gesture.lastX - gesture.startX;
      const dy = gesture.lastY - gesture.startY;
      finishGesture(dx, dy, true);
      suppressClickRef.current = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0 || !canStartSwipe(e.target)) return;
      gesture.active = true;
      gesture.mode = 'pointer';
      gesture.pointerId = e.pointerId;
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 18) {
          suppressClickRef.current = true;
          window.getSelection()?.removeAllRanges();
        }
        applyDrag(dx);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      gesture.active = false;
      gesture.mode = 'none';
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      gesture.active = false;
      gesture.mode = 'none';
      suppressClickRef.current = false;
      setSnapBack(true);
      setDragOffsetX(0);
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [selectedCard, closeCardDetail]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_CARDS.filter((card) => {
      if (arcanaFilter !== 'all' && card.arcanaType !== arcanaFilter) return false;
      if (suitFilter !== 'all' && card.suit !== suitFilter) return false;
      if (!q) return true;
      return (
        card.name[locale].toLowerCase().includes(q) ||
        card.keywords[locale].some((k) => k.toLowerCase().includes(q)) ||
        card.reversedKeywords[locale].some((k) => k.toLowerCase().includes(q)) ||
        card.shortSummary[locale].toLowerCase().includes(q) ||
        card.symbolism[locale].toLowerCase().includes(q) ||
        card.element[locale].toLowerCase().includes(q) ||
        Boolean(card.astrology && card.astrology[locale].toLowerCase().includes(q))
      );
    });
  }, [search, arcanaFilter, suitFilter, locale]);

  if (selectedCard) {
    return (
      <div
        ref={detailRef}
        key={selectedCard.id}
        onClickCapture={(e) => {
          if (suppressClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClickRef.current = false;
          }
        }}
        className="animate-view-up mx-auto max-w-3xl touch-pan-y"
      >
        <div
          style={{
            transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
            opacity: dragOffsetX !== 0 ? Math.max(0.68, 1 - Math.abs(dragOffsetX) / 260) : undefined,
            transition: snapBack ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out' : 'none',
          }}
          className="space-y-6"
        >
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
                {selectedCard.name[locale]}
              </h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#C9C5D0]">
                <span>
                  <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.element}: </span>
                  {selectedCard.element[locale]}
                </span>
                {selectedCard.astrology && (
                  <span>
                    <span className="font-semibold text-[#F5F1F5]">
                      {t.encyclopedia.astrology}:{' '}
                    </span>
                    {selectedCard.astrology[locale]}
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[#C9C5D0]">
                {selectedCard.shortSummary[locale]}
              </p>
              <div className="pt-1 text-xs text-[#C9C5D0]">
                <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.keywords}: </span>
                {selectedCard.keywords[locale].join(' · ')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#77718D]/20 pt-5 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-[#77718D]/20 bg-[#303044]/60 p-4">
              <h2 className="font-display text-xl font-semibold text-[#D2B982]">
                {t.common.upright}
              </h2>
              <p className="text-xs text-[#C9C5D0]">{selectedCard.keywords[locale].join(' · ')}</p>
              <p className="text-sm leading-relaxed text-[#F5F1F5]">
                {selectedCard.uprightDetails.general[locale]}
              </p>
              <div className="rounded-lg border border-[#D2B982]/25 bg-[#171923]/60 p-3 text-xs leading-relaxed text-[#C9C5D0]">
                <span className="font-semibold text-[#D2B982]">{t.encyclopedia.advice}: </span>
                {selectedCard.uprightDetails.advice[locale]}
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-[#77718D]/20 bg-[#303044]/60 p-4">
              <h2 className="font-display text-xl font-semibold text-[#B8A6A0]">
                {t.common.reversed}
              </h2>
              <p className="text-xs text-[#C9C5D0]">
                {selectedCard.reversedKeywords[locale].join(' · ')}
              </p>
              <p className="text-sm leading-relaxed text-[#F5F1F5]">
                {selectedCard.reversedDetails.general[locale]}
              </p>
              <div className="rounded-lg border border-[#B8A6A0]/25 bg-[#171923]/60 p-3 text-xs leading-relaxed text-[#C9C5D0]">
                <span className="font-semibold text-[#B8A6A0]">{t.encyclopedia.warning}: </span>
                {selectedCard.reversedDetails.warning[locale]}
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.encyclopedia.symbolism}
            </h2>
            <p className="text-sm leading-relaxed text-[#C9C5D0]">
              {selectedCard.symbolism[locale]}
            </p>
          </div>

          <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {t.encyclopedia.contextsTitle}
              </h2>
              <div className="flex gap-1.5 rounded-xl border border-[#77718D]/25 bg-[#171923]/70 p-1">
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => setSphereOrientation('upright')}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    sphereOrientation === 'upright'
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
                    sphereOrientation === 'reversed'
                      ? 'bg-[#B8A6A0] text-[#171923]'
                      : 'text-[#C9C5D0] hover:text-[#F5F1F5]'
                  }`}
                >
                  {t.common.reversed}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextLove}</p>
                <p className="mt-1 text-sm text-[#F5F1F5]">
                  {sphereOrientation === 'upright'
                    ? selectedCard.uprightDetails.love[locale]
                    : selectedCard.reversedDetails.love[locale]}
                </p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">
                  {t.encyclopedia.contextCareer}
                </p>
                <p className="mt-1 text-sm text-[#F5F1F5]">
                  {sphereOrientation === 'upright'
                    ? selectedCard.uprightDetails.career[locale]
                    : selectedCard.reversedDetails.career[locale]}
                </p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">
                  {t.encyclopedia.contextFinance}
                </p>
                <p className="mt-1 text-sm text-[#F5F1F5]">
                  {sphereOrientation === 'upright'
                    ? selectedCard.uprightDetails.finance[locale]
                    : selectedCard.reversedDetails.finance[locale]}
                </p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p
                  className={`text-xs font-semibold ${
                    sphereOrientation === 'upright' ? 'text-[#D2B982]' : 'text-[#B8A6A0]'
                  }`}
                >
                  {sphereOrientation === 'upright'
                    ? t.encyclopedia.advice
                    : t.encyclopedia.warning}
                </p>
                <p className="mt-1 text-sm text-[#F5F1F5]">
                  {sphereOrientation === 'upright'
                    ? selectedCard.uprightDetails.advice[locale]
                    : selectedCard.reversedDetails.warning[locale]}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-[#77718D]/20 pt-4 text-xs text-[#AAA5B8]">
            <p className="font-semibold text-[#C9C5D0]">{t.encyclopedia.sourceTitle}</p>
            <p className="mt-1">{selectedCard.sourceAttribution}</p>
            <p className="mt-0.5">{selectedCard.license}</p>
          </div>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div key="catalog" className="animate-view-up space-y-6">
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
                  {card.keywords[locale].slice(0, 2).join(' · ')}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
