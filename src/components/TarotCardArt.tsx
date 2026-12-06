import React, { useEffect, useRef, useState } from 'react';
import type { CardOrientation, Locale, TarotCard } from '../domain/types';
import { CARD_ART_MAP, CARD_ART_SCALE, MEDIA_ASSETS } from '../data/media';
import { MajorArcanaArt } from './tarotIllustrations/MajorArcanaArt';
import { MinorArcanaArt } from './tarotIllustrations/MinorArcanaArt';
import { TarotCardMotionOverlay } from './TarotCardMotionOverlay';

interface TarotCardArtProps {
  card: TarotCard;
  locale: Locale;
  orientation?: CardOrientation;
  faceDown?: boolean;
  revealOnMount?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'fluid';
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
  const courtLabels: Record<number, { ru: string; uk: string }> = {
    11: { ru: 'ПАЖ', uk: 'ПАЖ' },
    12: { ru: 'РЫЦАРЬ', uk: 'ЛИЦАР' },
    13: { ru: 'КОРОЛЕВА', uk: 'КОРОЛЕВА' },
    14: { ru: 'КОРОЛЬ', uk: 'КОРОЛЬ' },
  };
  return courtLabels[card.number]?.[locale] ?? ROMAN_MINOR[card.number];
}

export const TarotCardArt: React.FC<TarotCardArtProps> = ({
  card,
  locale,
  orientation = 'upright',
  faceDown = false,
  revealOnMount = false,
  size = 'md',
  onClick,
  className = '',
}) => {
  const [backImgFailed, setBackImgFailed] = useState(false);
  const [frontImgFailed, setFrontImgFailed] = useState(false);
  const [mountShowingBack, setMountShowingBack] = useState(revealOnMount && !faceDown);
  const [justRevealed, setJustRevealed] = useState(revealOnMount && !faceDown);
  const prevFaceDownRef = useRef(faceDown);

  useEffect(() => {
    if (!revealOnMount || faceDown) return;
    setMountShowingBack(true);
    setJustRevealed(true);
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        setMountShowingBack(false);
      });
    });
    const glowTimer = window.setTimeout(() => setJustRevealed(false), 950);
    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
      window.clearTimeout(glowTimer);
    };
  }, [revealOnMount, faceDown, card.id]);

  useEffect(() => {
    if (prevFaceDownRef.current && !faceDown) {
      setJustRevealed(true);
      const glowTimer = window.setTimeout(() => setJustRevealed(false), 950);
      prevFaceDownRef.current = faceDown;
      return () => window.clearTimeout(glowTimer);
    }
    prevFaceDownRef.current = faceDown;
  }, [faceDown]);

  const sizeClasses = {
    sm: 'w-32 aspect-[2/3]',
    md: 'w-44 aspect-[2/3]',
    lg: 'w-56 sm:w-60 aspect-[2/3]',
    fluid: 'w-full aspect-[2/3]',
  }[size];

  const Wrapper = onClick ? 'button' : 'div';
  const showBack = faceDown || mountShowingBack;

  const topLabel = getTopLabel(card, locale);
  const titleText = card.name[locale];
  const customArtworkUrl = CARD_ART_MAP[card.id];
  const customScaleClass = CARD_ART_SCALE[card.id] ?? 'scale-[1.09]';
  const isCompact = size === 'sm';
  const isFluid = size === 'fluid';
  const richMotion = size === 'md' || size === 'lg';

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
    return 'text-[11px] leading-tight tracking-wider sm:text-xs';
  };

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`perspective-1000 group relative block rounded-xl transition-transform duration-300 ease-out ${
        onClick
          ? 'cursor-pointer hover:-translate-y-1.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#D2B982]'
          : ''
      } ${sizeClasses} ${className}`}
    >
      <div
        className={`preserve-3d relative h-full w-full rounded-xl transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showBack ? 'rotate-y-180' : 'rotate-y-0'
        } ${justRevealed ? 'animate-card-reveal-glow' : ''}`}
      >
        {/* Front Face */}
        <div
          className={`backface-hidden absolute inset-0 flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#C6A768] bg-gradient-to-b from-[#F0E5CA] via-[#EADAB5] to-[#DFCB9D] shadow-xl transition-colors duration-200 ${
            isCompact ? 'p-1.5' : isFluid ? 'p-1.5 sm:p-2' : 'p-2'
          } ${onClick ? 'group-hover:border-[#E5CFA0]' : ''}`}
        >
          <div
            className={`flex h-full w-full flex-col overflow-hidden border-[1.5px] border-[#1B1817] bg-[#F5EBD0] ${
              orientation === 'reversed' ? 'rotate-180' : ''
            }`}
          >
        {/* Classic Rider-Waite-Smith top numeral bar */}
        <div className="border-b border-[#1B1817] bg-[#EFE3C5] py-0.5 text-center">
          <span className="font-display block text-[10px] leading-tight font-bold tracking-[0.18em] text-[#1B1817]">
            {topLabel}
          </span>
        </div>

        {/* Full-color Rider-Waite-Smith illustration window */}
        <div className="relative flex-1 overflow-hidden bg-[#F5EBD0]">
          <div className={`h-full w-full ${richMotion && !faceDown ? 'animate-art-breathe' : ''}`}>
          {customArtworkUrl && !frontImgFailed ? (
            <img
              src={customArtworkUrl}
              alt={titleText}
              referrerPolicy="no-referrer"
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

              {card.arcanaType === 'major' ? (
                <MajorArcanaArt number={card.number} />
              ) : (
                <MinorArcanaArt suit={card.suit ?? 'wands'} number={card.number} />
              )}
            </svg>
          )}
          </div>
          {!faceDown && <TarotCardMotionOverlay card={card} rich={richMotion} />}
        </div>

        {/* Classic Rider-Waite-Smith bottom ivory title nameplate */}
        <div
          className={`flex min-h-[20px] items-center justify-center border-t-[1.5px] border-[#1B1817] bg-[#EFE3C5] px-1 text-center ${
            isCompact || isFluid ? 'py-0.5' : 'py-1'
          }`}
        >
          <span className={`font-display block font-bold text-[#1B1817] uppercase ${getTitleClassName()}`}>
            {titleText}
          </span>
        </div>
        </div>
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
          <div
            aria-hidden="true"
            className="animate-back-pulse pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(210,185,130,0.28),transparent_68%)] mix-blend-screen"
          />
        </div>
      </div>
    </Wrapper>
  );
};
