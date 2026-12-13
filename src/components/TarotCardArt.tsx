import React, { useEffect, useRef, useState } from 'react';
import type { CardOrientation, Locale, TarotCard } from '../domain/types';
import { computePinchTransform } from '../domain/pinchZoom';
import { CARD_ART_MAP, CARD_ART_SCALE, MEDIA_ASSETS } from '../data/media';
import { MajorArcanaArt } from './tarotIllustrations/MajorArcanaArt';
import { MinorArcanaArt } from './tarotIllustrations/MinorArcanaArt';

interface TarotCardArtProps {
  card?: TarotCard;
  locale: Locale;
  orientation?: CardOrientation;
  faceDown?: boolean;
  revealOnMount?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'fluid';
  shineTrigger?: number;
  pinchZoom?: boolean;
  onClick?: () => void;
  className?: string;
}

const CARD_BACK_URL = MEDIA_ASSETS.tarotCardBack;

const ROMAN_MINOR: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
  11: 'PAGE',
  12: 'KNIGHT',
  13: 'QUEEN',
  14: 'KING',
};

function getTopLabel(card: TarotCard, locale: Locale): string {
  if (card.arcanaType === 'major') {
    return card.romanNumeral ?? String(card.number);
  }
  if (card.number <= 10) {
    return ROMAN_MINOR[card.number] ?? String(card.number);
  }
  const courtLabels: Record<number, { ru: string; uk: string; en: string }> = {
    11: { ru: 'ПАЖ', uk: 'ПАЖ', en: 'PAGE' },
    12: { ru: 'РЫЦАРЬ', uk: 'ЛИЦАР', en: 'KNIGHT' },
    13: { ru: 'КОРОЛЕВА', uk: 'КОРОЛЕВА', en: 'QUEEN' },
    14: { ru: 'КОРОЛЬ', uk: 'КОРОЛЬ', en: 'KING' },
  };
  return courtLabels[card.number]?.[locale] ?? ROMAN_MINOR[card.number];
}

const ClickGoldWaveOverlay: React.FC<{ burstId: number }> = ({ burstId }) => (
  <div
    key={burstId}
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-xl"
  >
    <div className="animate-card-gold-wave absolute -inset-y-4 -left-1/3 w-[72%] bg-gradient-to-r from-transparent via-[#F6C856]/80 to-transparent">
      <div className="absolute inset-y-0 left-[20%] w-[60%] bg-gradient-to-r from-transparent via-[#FFF6CC]/95 to-transparent" />
      <div className="absolute inset-y-0 left-[41%] w-[18%] bg-gradient-to-r from-transparent via-white/95 to-transparent" />
    </div>
    <div className="animate-card-gold-border absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_50%_50%,rgba(255,230,145,0.4),transparent_72%)] ring-2 ring-inset ring-[#FFE89E]" />
  </div>
);

export const TarotCardArt: React.FC<TarotCardArtProps> = ({
  card,
  locale,
  orientation = 'upright',
  faceDown = false,
  revealOnMount = false,
  size = 'md',
  shineTrigger,
  pinchZoom,
  onClick,
  className = '',
}) => {
  const [backImgFailed, setBackImgFailed] = useState(false);
  const [frontImgFailed, setFrontImgFailed] = useState(false);
  const [mountShowingBack, setMountShowingBack] = useState(revealOnMount && !faceDown);
  const [shineBurstId, setShineBurstId] = useState(0);
  const [isShining, setIsShining] = useState(false);
  const [zoomState, setZoomState] = useState({
    scale: 1,
    x: 0,
    y: 0,
    active: false,
    returning: false,
  });

  const rootRef = useRef<HTMLButtonElement & HTMLDivElement>(null);
  const shineTimerRef = useRef<number | null>(null);
  const returnTimerRef = useRef<number | null>(null);
  const lastTriggerAtRef = useRef(0);

  const isLargeCard = size === 'lg' || size === 'xl';
  const disableGoldWave = isLargeCard;
  const canPinchZoom = !faceDown && (pinchZoom ?? isLargeCard);

  useEffect(() => {
    if (!revealOnMount || faceDown) return;
    setMountShowingBack(true);
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        setMountShowingBack(false);
      });
    });
    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [revealOnMount, faceDown, card?.id]);

  useEffect(() => {
    return () => {
      if (shineTimerRef.current !== null) {
        window.clearTimeout(shineTimerRef.current);
      }
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!canPinchZoom) return;
    const el = rootRef.current;
    if (!el) return;

    const session = {
      active: false,
      initialDistance: 0,
      centerX: 0,
      centerY: 0,
      anchorX: 0,
      anchorY: 0,
    };

    const startPinch = (t1: Touch, t2: Touch) => {
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
        returnTimerRef.current = null;
      }
      const rect = el.getBoundingClientRect();
      session.active = true;
      session.initialDistance = Math.max(
        8,
        Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
      );
      session.centerX = rect.left + rect.width / 2;
      session.centerY = rect.top + rect.height / 2;
      session.anchorX = (t1.clientX + t2.clientX) / 2;
      session.anchorY = (t1.clientY + t2.clientY) / 2;
      setZoomState({ scale: 1, x: 0, y: 0, active: true, returning: false });
    };

    const endPinch = () => {
      if (!session.active) return;
      session.active = false;
      setZoomState({ scale: 1, x: 0, y: 0, active: false, returning: true });
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
      }
      returnTimerRef.current = window.setTimeout(() => {
        returnTimerRef.current = null;
        setZoomState({ scale: 1, x: 0, y: 0, active: false, returning: false });
      }, 300);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        startPinch(e.touches[0], e.touches[1]);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        if (!session.active) {
          startPinch(t1, t2);
          return;
        }
        const currentDistance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const next = computePinchTransform({
          initialDistance: session.initialDistance,
          currentDistance,
          centerX: session.centerX,
          centerY: session.centerY,
          anchorX: session.anchorX,
          anchorY: session.anchorY,
          midX,
          midY,
        });
        setZoomState({
          scale: next.scale,
          x: next.x,
          y: next.y,
          active: true,
          returning: false,
        });
      } else if (session.active) {
        endPinch();
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (session.active && e.touches.length < 2) {
        endPinch();
      }
    };

    const onTouchCancel = () => {
      if (session.active) {
        endPinch();
      }
    };

    const onGesturePrevent = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    el.addEventListener('gesturestart', onGesturePrevent, { passive: false });
    el.addEventListener('gesturechange', onGesturePrevent, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      el.removeEventListener('gesturestart', onGesturePrevent);
      el.removeEventListener('gesturechange', onGesturePrevent);
    };
  }, [canPinchZoom, card?.id]);

  const triggerGoldShine = () => {
    if (disableGoldWave) return;
    const now = Date.now();
    if (now - lastTriggerAtRef.current < 80) {
      return;
    }
    lastTriggerAtRef.current = now;
    if (shineTimerRef.current !== null) {
      window.clearTimeout(shineTimerRef.current);
    }
    setShineBurstId((prev) => prev + 1);
    setIsShining(true);
    shineTimerRef.current = window.setTimeout(() => {
      shineTimerRef.current = null;
      setIsShining(false);
    }, 880);
  };

  useEffect(() => {
    if (!disableGoldWave && shineTrigger && shineTrigger > 0) {
      triggerGoldShine();
    }
  }, [shineTrigger, disableGoldWave]);

  const handleCardClick = () => {
    if (!disableGoldWave) {
      triggerGoldShine();
    }
    onClick?.();
  };

  const sizeClasses = {
    sm: 'w-32 aspect-[2/3]',
    md: 'w-44 aspect-[2/3]',
    lg: 'w-56 sm:w-60 aspect-[2/3]',
    xl: 'w-full max-w-[440px] sm:w-72 md:w-80 aspect-[2/3]',
    fluid: 'w-full aspect-[2/3]',
  }[size];

  const Wrapper = onClick ? 'button' : 'div';
  const showBack = faceDown || mountShowingBack;

  const topLabel = card ? getTopLabel(card, locale) : '';
  const titleText = card ? (card.name[locale] ?? card.name.ru) : '';
  const artKey = card ? (CARD_ART_MAP[card.id] ? card.id : card.legacyId ?? card.id) : 'card-back';
  const customArtworkUrl = card ? CARD_ART_MAP[artKey] : undefined;
  const customScaleClass = card ? (CARD_ART_SCALE[artKey] ?? 'scale-[1.09]') : 'scale-[1.09]';
  const isCompact = size === 'sm';
  const isFluid = size === 'fluid';
  const isXl = size === 'xl';
  const isZoomElevated = zoomState.active || zoomState.returning || zoomState.scale > 1;

  const getTitleClassName = () => {
    const len = titleText.length;
    if (size === 'sm') {
      if (len >= 16) return 'text-[7.5px] leading-tight tracking-[-0.01em]';
      if (len >= 13) return 'text-[8px] leading-tight tracking-normal';
      return 'text-[9px] leading-tight tracking-wide';
    }
    if (size === 'fluid') {
      if (len >= 16) return 'text-[8.5px] leading-tight tracking-[-0.01em] sm:text-[9.5px]';
      if (len >= 13) return 'text-[9px] leading-tight tracking-normal sm:text-[10.5px]';
      return 'text-[10px] leading-tight tracking-wide sm:text-xs';
    }
    if (size === 'md') {
      if (len >= 16) return 'text-[9.5px] leading-tight tracking-normal';
      return 'text-[10.5px] leading-tight tracking-wider';
    }
    if (size === 'xl') {
      if (len >= 16) return 'text-[11px] leading-tight tracking-normal sm:text-xs';
      return 'text-xs leading-tight tracking-wider sm:text-sm';
    }
    return 'text-[11px] leading-tight tracking-wider sm:text-xs';
  };

  return (
    <Wrapper
      ref={rootRef}
      type={onClick ? 'button' : undefined}
      onClick={onClick || !disableGoldWave ? handleCardClick : undefined}
      className={`perspective-1000 group relative block rounded-xl transition-transform duration-300 ease-out ${
        onClick
          ? 'cursor-pointer hover:-translate-y-1.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#D2B982]'
          : !disableGoldWave
            ? 'cursor-pointer active:scale-[0.98]'
            : ''
      } ${canPinchZoom ? (zoomState.active ? 'touch-none select-none' : 'touch-pan-y select-none') : ''} ${
        isZoomElevated ? 'z-40' : ''
      } ${sizeClasses} ${className}`}
    >
      {isShining && !disableGoldWave && (
        <div
          key={`aura-${shineBurstId}`}
          aria-hidden="true"
          className="animate-card-gold-aura pointer-events-none absolute inset-0 rounded-xl"
        />
      )}
      <div
        style={
          canPinchZoom && (zoomState.active || zoomState.returning || zoomState.scale !== 1)
            ? {
                transform: `translate3d(${zoomState.x}px, ${zoomState.y}px, 0) scale(${zoomState.scale})`,
                transition: zoomState.returning
                  ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
                willChange: 'transform',
              }
            : undefined
        }
        className="h-full w-full"
      >
        <div
          className={`preserve-3d relative h-full w-full rounded-xl transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showBack ? 'rotate-y-180' : 'rotate-y-0'
          }`}
        >
          {/* Front Face */}
          <div
            className={`backface-hidden absolute inset-0 flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#C6A768] bg-gradient-to-b from-[#F0E5CA] via-[#EADAB5] to-[#DFCB9D] shadow-xl transition-colors duration-200 ${
              isCompact ? 'p-1.5' : isFluid ? 'p-1.5 sm:p-2' : isXl ? 'p-2.5' : 'p-2'
            } ${onClick ? 'group-hover:border-[#E5CFA0]' : ''} ${
              zoomState.active && zoomState.scale > 1.02 ? 'shadow-2xl ring-1 ring-[#D2B982]/60' : ''
            }`}
          >
            <div
              className={`flex h-full w-full flex-col overflow-hidden border-[1.5px] border-[#1B1817] bg-[#F5EBD0] ${
                orientation === 'reversed' ? 'rotate-180' : ''
              }`}
            >
              {/* Classic Rider-Waite-Smith top numeral bar */}
              <div className="border-b border-[#1B1817] bg-[#EFE3C5] py-0.5 text-center">
                <span
                  className={`font-display block leading-tight font-bold tracking-[0.18em] text-[#1B1817] ${
                    isXl ? 'text-xs' : 'text-[10px]'
                  }`}
                >
                  {topLabel}
                </span>
              </div>

              {/* Full-color Rider-Waite-Smith illustration window */}
              <div className="relative flex-1 overflow-hidden bg-[#F5EBD0]">
                {customArtworkUrl && !frontImgFailed ? (
                  <img
                    src={customArtworkUrl}
                    alt={titleText}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setFrontImgFailed(true)}
                    className={`h-full w-full ${customScaleClass} object-cover object-center`}
                  />
                ) : (
                  <svg
                    viewBox="0 0 200 240"
                    preserveAspectRatio="xMidYMid slice"
                    className="h-full w-full"
                    role="img"
                    aria-label={titleText}
                  >
                    <defs>
                      <linearGradient id="rwsSkyYellow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F8DC68" />
                        <stop offset="100%" stopColor="#F2C646" />
                      </linearGradient>
                      <linearGradient id="rwsSkyBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6BB9E2" />
                        <stop offset="100%" stopColor="#BCE1F2" />
                      </linearGradient>
                      <linearGradient id="rwsSkyDawn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8DB1CF" />
                        <stop offset="100%" stopColor="#E6CF9D" />
                      </linearGradient>
                      <linearGradient id="rwsSkyStorm" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#526275" />
                        <stop offset="100%" stopColor="#8998AA" />
                      </linearGradient>
                      <linearGradient id="rwsMeadow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8CB05D" />
                        <stop offset="100%" stopColor="#5E843C" />
                      </linearGradient>
                      <linearGradient id="rwsSea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4F8DB9" />
                        <stop offset="100%" stopColor="#2F628B" />
                      </linearGradient>
                      <linearGradient id="rwsRobeRed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#CE3E2E" />
                        <stop offset="100%" stopColor="#942419" />
                      </linearGradient>
                      <linearGradient id="rwsRobeBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#437DB8" />
                        <stop offset="100%" stopColor="#27517D" />
                      </linearGradient>
                      <linearGradient id="rwsStone" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C4BCAE" />
                        <stop offset="100%" stopColor="#948B7B" />
                      </linearGradient>
                    </defs>

                    {card ? (
                      card.arcanaType === 'major' ? (
                        <MajorArcanaArt number={card.number} />
                      ) : (
                        <MinorArcanaArt suit={card.suit ?? 'wands'} number={card.number} />
                      )
                    ) : null}
                  </svg>
                )}
              </div>

              {/* Classic Rider-Waite-Smith bottom ivory title nameplate */}
              <div
                className={`flex min-h-[20px] items-center justify-center border-t-[1.5px] border-[#1B1817] bg-[#EFE3C5] px-1 text-center ${
                  isCompact || isFluid ? 'py-0.5' : isXl ? 'py-1.5' : 'py-1'
                }`}
              >
                <span className={`font-display block font-bold text-[#1B1817] uppercase ${getTitleClassName()}`}>
                  {titleText}
                </span>
              </div>
            </div>

            {isShining && !disableGoldWave && <ClickGoldWaveOverlay burstId={shineBurstId} />}
          </div>

          {/* Back Face */}
          <div
            className={`backface-hidden rotate-y-180 absolute inset-0 overflow-hidden rounded-xl border border-[#D2B982]/55 bg-[#12141E] shadow-xl ${
              onClick ? 'group-hover:border-[#D2B982]' : ''
            }`}
          >
            {!backImgFailed ? (
              <img
                src={CARD_BACK_URL}
                alt="ARCANA Tarot Card Back"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => setBackImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#222438] to-[#12141E] p-3">
                <div className="flex h-full w-full items-center justify-center rounded-lg border border-[#D2B982]/50">
                  <div className="h-10 w-10 rotate-45 border border-[#D2B982]/70" />
                </div>
              </div>
            )}

            {isShining && !disableGoldWave && <ClickGoldWaveOverlay burstId={shineBurstId} />}
          </div>
        </div>
      </div>
    </Wrapper>
  );
};
