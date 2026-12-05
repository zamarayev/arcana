import React, { useId, useState } from 'react';
import type { CardOrientation, Locale, TarotCard } from '../domain/types';
import { MEDIA_ASSETS } from '../data/media';
import { MajorArcanaArt } from './tarotIllustrations/MajorArcanaArt';
import { MinorArcanaArt } from './tarotIllustrations/MinorArcanaArt';

interface TarotCardArtProps {
  card: TarotCard;
  locale: Locale;
  orientation?: CardOrientation;
  faceDown?: boolean;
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
  size = 'md',
  onClick,
  className = '',
}) => {
  const [backImgFailed, setBackImgFailed] = useState(false);
  const uid = useId().replace(/:/g, '');

  const sizeClasses = {
    sm: 'w-32 aspect-[2/3]',
    md: 'w-44 aspect-[2/3]',
    lg: 'w-56 sm:w-60 aspect-[2/3]',
    fluid: 'w-full aspect-[2/3]',
  }[size];

  const Wrapper = onClick ? 'button' : 'div';

  if (faceDown) {
    return (
      <Wrapper
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        className={`relative overflow-hidden rounded-xl border border-[#D2B982]/55 bg-[#12141E] shadow-xl transition-transform duration-200 ${
          onClick
            ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#D2B982]'
            : ''
        } ${sizeClasses} ${className}`}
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
      </Wrapper>
    );
  }

  const topLabel = getTopLabel(card, locale);
  const gradientId = `goldGlow-${uid}`;
  const cardBgId = `cardBg-${uid}`;

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-[#D2B982]/60 bg-[#12141E] p-1.5 shadow-xl transition-transform duration-200 ${
        onClick
          ? 'cursor-pointer hover:-translate-y-1 hover:border-[#E5CFA0] focus-visible:outline-2 focus-visible:outline-[#D2B982]'
          : ''
      } ${sizeClasses} ${className}`}
    >
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#D2B982]/35 bg-[#171923] ${
          orientation === 'reversed' ? 'rotate-180' : ''
        }`}
      >
        {/* Full illustrated engraved tarot canvas */}
        <svg
          viewBox="0 0 200 300"
          className="h-full w-full"
          role="img"
          aria-label={card.name[locale]}
        >
          <defs>
            <radialGradient id={cardBgId} cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor="#262942" />
              <stop offset="62%" stopColor="#191B2C" />
              <stop offset="100%" stopColor="#12141E" />
            </radialGradient>
            <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E5CFA0" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#D2B982" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#D2B982" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`goldStroke-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E5CFA0" />
              <stop offset="50%" stopColor="#D2B982" />
              <stop offset="100%" stopColor="#A68B55" />
            </linearGradient>
          </defs>

          {/* Deep midnight field */}
          <rect x="0" y="0" width="200" height="300" fill={`url(#${cardBgId})`} />

          {/* Subtle celestial stars in background */}
          <g fill="#E5CFA0" fillOpacity="0.45">
            <circle cx="34" cy="48" r="0.9" />
            <circle cx="166" cy="52" r="0.9" />
            <circle cx="28" cy="140" r="0.8" />
            <circle cx="172" cy="136" r="0.8" />
            <circle cx="38" cy="226" r="0.9" />
            <circle cx="162" cy="224" r="0.9" />
          </g>

          {/* Outer gilded border & arched sanctuary frame */}
          <rect
            x="6"
            y="6"
            width="188"
            height="288"
            rx="6"
            fill="none"
            stroke={`url(#goldStroke-${uid})`}
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
          <path
            d="M14 252 V46 Q100 12 186 46 V252 Z"
            fill="none"
            stroke="#D2B982"
            strokeWidth="1"
            strokeOpacity="0.45"
          />

          {/* Corner filigree ornaments */}
          <g stroke="#D2B982" strokeWidth="1" strokeOpacity="0.6" fill="none">
            <path d="M10 22 L10 10 L22 10" />
            <path d="M178 10 L190 10 L190 22" />
            <path d="M10 278 L10 290 L22 290" />
            <path d="M178 290 L190 290 L190 278" />
          </g>

          {/* Top Roman numeral / Rank cartouche */}
          <rect
            x="64"
            y="13"
            width="72"
            height="18"
            rx="9"
            fill="#141622"
            stroke="#D2B982"
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
          <text
            x="100"
            y="25.5"
            textAnchor="middle"
            fill="#E5CFA0"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="1.6"
            fontFamily="Cormorant Garamond, Georgia, serif"
          >
            {topLabel}
          </text>

          {/* Central Artwork */}
          <g transform="translate(0, 12)">
            {card.arcanaType === 'major' ? (
              <MajorArcanaArt number={card.number} />
            ) : (
              <MinorArcanaArt suit={card.suit ?? 'wands'} number={card.number} />
            )}
          </g>

          {/* Bottom Nameplate Cartouche */}
          <rect
            x="14"
            y="256"
            width="172"
            height="32"
            rx="3"
            fill="#141622"
            fillOpacity="0.95"
            stroke="#D2B982"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <line
            x1="20"
            y1="260"
            x2="180"
            y2="260"
            stroke="#D2B982"
            strokeOpacity="0.25"
            strokeWidth="0.7"
          />
          <text
            x="100"
            y="276"
            textAnchor="middle"
            fill="#F5F1F5"
            fontSize={card.name[locale].length > 16 ? '10.5' : '12.5'}
            fontWeight="600"
            letterSpacing="0.5"
            fontFamily="Cormorant Garamond, Georgia, serif"
          >
            {card.name[locale]}
          </text>
        </svg>
      </div>
    </Wrapper>
  );
};
