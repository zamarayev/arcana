import React from 'react';
import type { TarotSuit } from '../../domain/types';

interface MinorArtProps {
  suit: TarotSuit;
  number: number; // 1..14 (11=Page, 12=Knight, 13=Queen, 14=King)
}

function SuitToken({
  suit,
  x,
  y,
  scale = 1,
  angle = 0,
}: {
  suit: TarotSuit;
  x: number;
  y: number;
  scale?: number;
  angle?: number;
}) {
  const transform = `translate(${x}, ${y}) rotate(${angle}) scale(${scale})`;

  switch (suit) {
    case 'wands':
      return (
        <g transform={transform} stroke="#D2B982" strokeWidth="1.5" fill="none">
          <line x1="0" y1="-22" x2="0" y2="22" stroke="#E5CFA0" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M0 -10 C7 -14, 10 -8, 0 -4" fill="#D2B982" fillOpacity="0.28" />
          <path d="M0 4 C-7 0, -10 6, 0 10" fill="#D2B982" fillOpacity="0.28" />
          <circle cx="0" cy="-23" r="2.5" fill="#E5CFA0" />
        </g>
      );
    case 'cups':
      return (
        <g transform={transform} stroke="#D2B982" strokeWidth="1.4" fill="none">
          <path
            d="M-11 -12 H11 C11 2, 5 7, 0 7 C-5 7, -11 2, -11 -12 Z"
            fill="#D2B982"
            fillOpacity="0.22"
          />
          <line x1="0" y1="7" x2="0" y2="17" strokeWidth="1.6" />
          <line x1="-8" y1="17" x2="8" y2="17" strokeWidth="1.6" />
          <line x1="-11" y1="-8" x2="11" y2="-8" stroke="#E5CFA0" strokeOpacity="0.6" strokeWidth="0.9" />
        </g>
      );
    case 'swords':
      return (
        <g transform={transform} stroke="#E5CFA0" strokeWidth="1.4" fill="none">
          <path d="M0 -24 L3 -16 L2.2 12 L-2.2 12 L-3 -16 Z" fill="#D2B982" fillOpacity="0.18" />
          <line x1="0" y1="-24" x2="0" y2="22" strokeWidth="1.5" />
          <path d="M-9 11 Q0 15 9 11" stroke="#D2B982" strokeWidth="1.7" />
          <circle cx="0" cy="23" r="2.4" fill="#D2B982" />
        </g>
      );
    case 'pentacles':
      return (
        <g transform={transform} stroke="#D2B982" strokeWidth="1.4" fill="none">
          <circle cx="0" cy="0" r="14" fill="#222438" stroke="#D2B982" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="11" stroke="#E5CFA0" strokeOpacity="0.45" strokeWidth="0.8" />
          <polygon
            points="0,-10 2.9,-3.2 10,-3.2 4.3,1.2 6.4,8.2 0,4 -6.4,8.2 -4.3,1.2 -10,-3.2 -2.9,-3.2"
            fill="#D2B982"
            fillOpacity="0.22"
            stroke="#E5CFA0"
            strokeWidth="1.1"
          />
        </g>
      );
  }
}

function SuitBackdrop({ suit }: { suit: TarotSuit }) {
  switch (suit) {
    case 'wands':
      return (
        <g opacity="0.55">
          <circle cx="100" cy="58" r="22" fill="url(#goldGlow)" />
          <path d="M22 192 Q64 166 104 184 Q142 164 178 188" fill="none" stroke="#77718D" strokeWidth="1.2" />
          <path d="M22 212 Q95 190 178 214" fill="none" stroke="#D2B982" strokeOpacity="0.35" strokeWidth="1" />
        </g>
      );
    case 'cups':
      return (
        <g opacity="0.6">
          <path d="M22 186 Q48 176 74 186 Q100 196 126 186 Q152 176 178 186" fill="none" stroke="#77718D" strokeWidth="1.3" />
          <path d="M22 204 Q48 194 74 204 Q100 214 126 204 Q152 194 178 204" fill="none" stroke="#AAA5B8" strokeOpacity="0.55" strokeWidth="1.1" />
          <path d="M22 220 Q100 212 178 220" fill="none" stroke="#D2B982" strokeOpacity="0.35" strokeWidth="1" />
        </g>
      );
    case 'swords':
      return (
        <g opacity="0.55">
          <path d="M30 62 Q64 48 92 60 Q124 44 168 62" fill="none" stroke="#77718D" strokeWidth="1.3" />
          <path d="M22 196 L64 170 L100 186 L138 166 L178 196" fill="none" stroke="#77718D" strokeWidth="1.2" />
        </g>
      );
    case 'pentacles':
      return (
        <g opacity="0.55">
          <path d="M36 52 Q100 30 164 52" fill="none" stroke="#D2B982" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 4" />
          <path d="M22 192 Q75 170 125 186 Q155 196 178 180" fill="none" stroke="#77718D" strokeWidth="1.3" />
        </g>
      );
  }
}

function AceScene({ suit }: { suit: TarotSuit }) {
  return (
    <g>
      <circle cx="100" cy="116" r="46" fill="url(#goldGlow)" />
      {/* Celestial cloud & emerging radiant cuff */}
      <path
        d="M28 118 Q44 102 64 110 Q76 96 92 108 L92 128 Q64 134 28 124 Z"
        fill="#222438"
        stroke="#77718D"
        strokeWidth="1.2"
      />
      {/* Radiant droplets / sparks */}
      {[-34, -18, 18, 34].map((dx, i) => (
        <circle
          key={i}
          cx={100 + dx}
          cy={82 + (i % 2) * 18}
          r="2.2"
          fill="#E5CFA0"
          fillOpacity="0.85"
        />
      ))}
      <SuitToken suit={suit} x={100} y={118} scale={2.05} />
      {suit === 'swords' && (
        <path
          d="M84 54 L90 42 L100 48 L110 42 L116 54 Z"
          fill="none"
          stroke="#E5CFA0"
          strokeWidth="1.3"
        />
      )}
      {suit === 'pentacles' && (
        <path d="M44 206 Q100 176 156 206" fill="none" stroke="#D2B982" strokeWidth="1.4" />
      )}
    </g>
  );
}

function CourtScene({ suit, number }: { suit: TarotSuit; number: number }) {
  // 11 = Page, 12 = Knight, 13 = Queen, 14 = King
  const isKnight = number === 12;
  const isQueen = number === 13;
  const isKing = number === 14;

  return (
    <g>
      <SuitBackdrop suit={suit} />
      {isKnight ? (
        // Dynamic mounted rider silhouette
        <g>
          <path
            d="M42 184 Q56 140 94 142 Q122 144 138 118 Q146 124 140 138 Q126 154 128 184"
            fill="#222438"
            stroke="#D2B982"
            strokeWidth="1.5"
          />
          <path d="M56 184 L48 206 M82 184 L90 206 M118 180 L134 202" stroke="#D2B982" strokeWidth="1.5" />
          {/* Rider */}
          <circle cx="98" cy="96" r="9" fill="#2A2D46" stroke="#E5CFA0" strokeWidth="1.5" />
          <path d="M92 86 Q102 74 114 82" fill="none" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M84 142 L90 108 L108 108 L112 142 Z" fill="#2D2F48" stroke="#D2B982" strokeWidth="1.4" />
          <SuitToken suit={suit} x={136} y={96} scale={1.15} angle={14} />
        </g>
      ) : (
        // Standing Page or Enthroned Queen / King
        <g>
          {(isQueen || isKing) && (
            <rect
              x="52"
              y="72"
              width="96"
              height="128"
              rx="4"
              fill="#1E2034"
              stroke="#77718D"
              strokeWidth="1.3"
            />
          )}
          {/* Crown / Cap */}
          {isKing ? (
            <path d="M85 64 L90 50 L100 58 L110 50 L115 64 Z" fill="#D2B982" />
          ) : isQueen ? (
            <path d="M88 64 Q100 50 112 64 Z" fill="none" stroke="#E5CFA0" strokeWidth="1.5" />
          ) : (
            <path d="M88 68 Q102 56 116 66" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          )}
          {/* Figure */}
          <circle cx="100" cy="78" r="9.5" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path
            d={isKing ? 'M70 190 L82 94 L118 94 L130 190 Z' : 'M74 190 L85 94 L115 94 L126 190 Z'}
            fill="#2B2E48"
            stroke="#D2B982"
            strokeWidth="1.5"
          />
          <SuitToken
            suit={suit}
            x={isKing || isQueen ? 132 : 128}
            y={120}
            scale={1.2}
          />
        </g>
      )}
    </g>
  );
}

function getPipPositions(number: number): Array<[number, number, number?]> {
  switch (number) {
    case 2:
      return [
        [68, 122],
        [132, 122],
      ];
    case 3:
      return [
        [100, 74],
        [64, 150],
        [136, 150],
      ];
    case 4:
      return [
        [66, 84],
        [134, 84],
        [66, 162],
        [134, 162],
      ];
    case 5:
      return [
        [64, 78],
        [136, 78],
        [100, 122],
        [64, 166],
        [136, 166],
      ];
    case 6:
      return [
        [66, 72],
        [134, 72],
        [66, 122],
        [134, 122],
        [66, 172],
        [134, 172],
      ];
    case 7:
      return [
        [64, 68],
        [136, 68],
        [100, 96],
        [64, 128],
        [136, 128],
        [64, 176],
        [136, 176],
      ];
    case 8:
      return [
        [64, 64],
        [136, 64],
        [64, 104],
        [136, 104],
        [64, 144],
        [136, 144],
        [64, 184],
        [136, 184],
      ];
    case 9:
      return [
        [62, 62],
        [138, 62],
        [62, 102],
        [138, 102],
        [100, 122],
        [62, 142],
        [138, 142],
        [62, 182],
        [138, 182],
      ];
    case 10:
    default:
      return [
        [62, 58],
        [138, 58],
        [100, 82],
        [62, 112],
        [138, 112],
        [62, 148],
        [138, 148],
        [100, 170],
        [62, 192],
        [138, 192],
      ];
  }
}

export const MinorArcanaArt: React.FC<MinorArtProps> = ({ suit, number }) => {
  if (number === 1) {
    return <AceScene suit={suit} />;
  }
  if (number >= 11) {
    return <CourtScene suit={suit} number={number} />;
  }

  // Iconic scenic overrides for classic recognizable Minor Arcana cards
  if (suit === 'swords' && number === 3) {
    return (
      <g>
        <SuitBackdrop suit="swords" />
        {/* Pierced heart */}
        <path
          d="M100 154 C62 128, 60 88, 86 84 C96 82, 100 92, 100 96 C100 92, 104 82, 114 84 C140 88, 138 128, 100 154 Z"
          fill="#2B2235"
          stroke="#B8A6A0"
          strokeWidth="1.6"
        />
        <SuitToken suit="swords" x={100} y={118} scale={1.4} />
        <SuitToken suit="swords" x={84} y={118} scale={1.25} angle={-32} />
        <SuitToken suit="swords" x={116} y={118} scale={1.25} angle={32} />
      </g>
    );
  }

  if (suit === 'cups' && number === 2) {
    return (
      <g>
        <SuitBackdrop suit="cups" />
        {/* Caduceus winged emblem between two cups */}
        <line x1="100" y1="68" x2="100" y2="148" stroke="#E5CFA0" strokeWidth="1.4" />
        <path d="M84 80 Q100 70 116 80" fill="none" stroke="#D2B982" strokeWidth="1.4" />
        <circle cx="100" cy="64" r="7" fill="none" stroke="#D2B982" strokeWidth="1.3" />
        <SuitToken suit="cups" x={62} y={142} scale={1.3} />
        <SuitToken suit="cups" x={138} y={142} scale={1.3} />
      </g>
    );
  }

  if (suit === 'wands' && number === 8) {
    return (
      <g>
        <SuitBackdrop suit="wands" />
        {Array.from({ length: 8 }, (_, idx) => {
          const y = 62 + idx * 17;
          return <SuitToken key={idx} suit="wands" x={100} y={y} scale={0.95} angle={58} />;
        })}
      </g>
    );
  }

  const pips = getPipPositions(number);
  const pipScale = number <= 4 ? 1.15 : number <= 7 ? 0.92 : 0.78;

  return (
    <g>
      <SuitBackdrop suit={suit} />
      {number === 10 && suit === 'pentacles' && (
        <path d="M44 198 V74 Q100 34 156 74 V198" fill="none" stroke="#77718D" strokeOpacity="0.4" strokeWidth="1.4" />
      )}
      {pips.map(([x, y, angle], idx) => (
        <SuitToken key={idx} suit={suit} x={x} y={y} scale={pipScale} angle={angle ?? 0} />
      ))}
    </g>
  );
};
