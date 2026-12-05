import React, { useState } from 'react';
import type { CardOrientation, Locale, TarotCard } from '../domain/types';
import { MEDIA_ASSETS } from '../data/media';

interface TarotCardArtProps {
  card: TarotCard;
  locale: Locale;
  orientation?: CardOrientation;
  faceDown?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

const CARD_BACK_URL = MEDIA_ASSETS.tarotCardBack;

function SuitOrArcanaEmblem({ card }: { card: TarotCard }) {
  if (card.arcanaType === 'major') {
    const n = card.number;
    // Distinct sacred geometry variations per Major Arcana
    if (n === 17 || n === 19) {
      // Star / Sun radiant star
      return (
        <g stroke="#D2B982" strokeWidth="1.35" fill="none">
          <circle cx="70" cy="94" r="24" strokeOpacity="0.45" />
          <path d="M70 56 L76 86 L106 94 L76 102 L70 132 L64 102 L34 94 L64 86 Z" fill="#D2B982" fillOpacity="0.14" />
          <circle cx="70" cy="94" r="6" fill="#D2B982" />
        </g>
      );
    }
    if (n === 2 || n === 18) {
      // High Priestess / Moon crescent
      return (
        <g stroke="#D2B982" strokeWidth="1.35" fill="none">
          <circle cx="70" cy="94" r="28" strokeOpacity="0.35" strokeDasharray="3 4" />
          <path d="M76 68 A26 26 0 1 0 76 120 A20 20 0 1 1 76 68 Z" fill="#D2B982" fillOpacity="0.22" />
          <circle cx="86" cy="94" r="3" fill="#D2B982" />
        </g>
      );
    }
    if (n === 10 || n === 21) {
      // Wheel / World mandala
      return (
        <g stroke="#D2B982" strokeWidth="1.35" fill="none">
          <circle cx="70" cy="94" r="29" />
          <circle cx="70" cy="94" r="18" strokeOpacity="0.55" />
          <line x1="70" y1="65" x2="70" y2="123" strokeOpacity="0.5" />
          <line x1="41" y1="94" x2="99" y2="94" strokeOpacity="0.5" />
          <line x1="49" y1="73" x2="91" y2="115" strokeOpacity="0.35" />
          <line x1="91" y1="73" x2="49" y2="115" strokeOpacity="0.35" />
          <circle cx="70" cy="94" r="5" fill="#D2B982" />
        </g>
      );
    }
    return (
      <g stroke="#D2B982" strokeWidth="1.35" fill="none">
        <polygon points="70,60 100,94 70,128 40,94" fill="#D2B982" fillOpacity="0.1" />
        <circle cx="70" cy="94" r="19" strokeOpacity="0.65" />
        <polygon points="70,74 86,104 54,104" strokeOpacity="0.85" />
        <circle cx="70" cy="94" r="3" fill="#D2B982" />
      </g>
    );
  }

  // Minor arcana suit emblems
  switch (card.suit) {
    case 'wands':
      return (
        <g stroke="#D2B982" strokeWidth="1.4" fill="none">
          <line x1="70" y1="58" x2="70" y2="130" strokeWidth="2" />
          <path d="M70 72 C82 65, 86 76, 70 82" fill="#D2B982" fillOpacity="0.18" />
          <path d="M70 92 C58 85, 54 96, 70 102" fill="#D2B982" fillOpacity="0.18" />
          <circle cx="70" cy="56" r="4.5" fill="#D2B982" />
        </g>
      );
    case 'cups':
      return (
        <g stroke="#D2B982" strokeWidth="1.4" fill="none">
          <path d="M50 72 H90 C90 96, 78 104, 70 104 C62 104, 50 96, 50 72 Z" fill="#D2B982" fillOpacity="0.15" />
          <line x1="70" y1="104" x2="70" y2="124" strokeWidth="1.8" />
          <line x1="56" y1="124" x2="84" y2="124" strokeWidth="1.8" />
          <path d="M62 63 Q70 55 78 63" strokeOpacity="0.6" />
        </g>
      );
    case 'swords':
      return (
        <g stroke="#D2B982" strokeWidth="1.4" fill="none">
          <line x1="70" y1="54" x2="70" y2="128" strokeWidth="2" />
          <path d="M70 52 L75 66 L70 108 L65 66 Z" fill="#D2B982" fillOpacity="0.16" />
          <path d="M52 108 Q70 115 88 108" strokeWidth="1.8" />
          <circle cx="70" cy="130" r="3.5" fill="#D2B982" />
        </g>
      );
    case 'pentacles':
    default:
      return (
        <g stroke="#D2B982" strokeWidth="1.35" fill="none">
          <circle cx="70" cy="94" r="27" fill="#D2B982" fillOpacity="0.1" />
          <polygon
            points="70,69 76,87 95,87 80,98 85,116 70,105 55,116 60,98 45,87 64,87"
            strokeLinejoin="round"
            fill="#D2B982"
            fillOpacity="0.12"
          />
        </g>
      );
  }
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

  const sizeClasses = {
    sm: 'w-28 aspect-[2/3]',
    md: 'w-40 aspect-[2/3]',
    lg: 'w-52 sm:w-56 aspect-[2/3]',
  }[size];

  const rankBadge =
    card.arcanaType === 'major'
      ? card.romanNumeral ?? String(card.number)
      : String(card.number);

  const Wrapper = onClick ? 'button' : 'div';

  if (faceDown) {
    return (
      <Wrapper
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        className={`relative overflow-hidden rounded-xl border border-[#D2B982]/40 bg-[#171923] shadow-lg transition-transform duration-200 ${
          onClick ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#D2B982]' : ''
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
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#222438] to-[#171923] p-3">
            <div className="flex h-full w-full items-center justify-center rounded-lg border border-[#D2B982]/50">
              <div className="h-10 w-10 rotate-45 border border-[#D2B982]/70" />
            </div>
          </div>
        )}
      </Wrapper>
    );
  }

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#D2B982]/45 bg-gradient-to-b from-[#222438] via-[#1C1E2E] to-[#171923] p-2.5 text-center shadow-lg transition-transform duration-200 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#D2B982]' : ''
      } ${sizeClasses} ${className}`}
    >
      <div
        className={`flex h-full w-full flex-col items-center justify-between rounded-lg border border-[#D2B982]/25 px-2 py-2.5 ${
          orientation === 'reversed' ? 'rotate-180' : ''
        }`}
      >
        <span className="font-display text-xs tracking-widest text-[#D2B982] tabular-nums">
          {rankBadge}
        </span>

        <svg
          viewBox="0 0 140 170"
          className="w-full flex-1"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="8"
            width="120"
            height="154"
            rx="6"
            stroke="#77718D"
            strokeOpacity="0.3"
            strokeWidth="1"
            fill="none"
          />
          <circle
            cx="70"
            cy="94"
            r="42"
            stroke="#D2B982"
            strokeOpacity="0.18"
            strokeWidth="1"
            fill="none"
          />
          <SuitOrArcanaEmblem card={card} />
        </svg>

        <span className="font-display line-clamp-2 text-xs leading-tight font-semibold text-[#F5F1F5] sm:text-sm">
          {card.name[locale]}
        </span>
      </div>
    </Wrapper>
  );
};
