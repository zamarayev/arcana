import React from 'react';
import type { TarotSuit } from '../../domain/types';

interface MinorArtProps {
  suit: TarotSuit;
  number: number; // 1..14
}

const INK = '#1B1817';

function SuitEmblem({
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
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="-2.4" y="-20" width="4.8" height="40" rx="1.6" fill="#9A6F3A" strokeWidth="1.2" />
          <path d="M2.4 -8 C9 -13, 12 -6, 2.4 -2 Z" fill="#5A8F49" strokeWidth="1" />
          <path d="M-2.4 4 C-9 -1, -12 6, -2.4 10 Z" fill="#5A8F49" strokeWidth="1" />
          <path d="M2.4 12 C8 8, 10 14, 2.4 16 Z" fill="#5A8F49" strokeWidth="0.9" />
        </g>
      );
    case 'cups':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-10 -12 H10 C10 2, 5 7, 0 7 C-5 7, -10 2, -10 -12 Z" fill="#E8BA46" strokeWidth="1.3" />
          <rect x="-2" y="7" width="4" height="8" fill="#D49B38" strokeWidth="1.1" />
          <path d="M-8 16 H8 L6 13 H-6 Z" fill="#E8BA46" strokeWidth="1.2" />
        </g>
      );
    case 'swords':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -22 L3 -13 L2.2 10 L-2.2 10 L-3 -13 Z" fill="#CBD5DF" strokeWidth="1.2" />
          <line x1="0" y1="-21" x2="0" y2="10" stroke="#7A8694" strokeWidth="0.9" />
          <path d="M-9 9 Q0 13 9 9 L8 12 Q0 15 -8 12 Z" fill="#E8BA46" strokeWidth="1.1" />
          <rect x="-1.5" y="12" width="3" height="7" fill="#7A5226" strokeWidth="1" />
          <circle cx="0" cy="20" r="2.4" fill="#E8BA46" strokeWidth="1.1" />
        </g>
      );
    case 'pentacles':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="13" fill="#E8BA46" strokeWidth="1.3" />
          <circle cx="0" cy="0" r="10.2" fill="#F4D77B" strokeWidth="0.9" />
          <polygon
            points="0,-9 2.6,-2.8 9,-2.8 3.9,1.1 5.8,7.4 0,3.6 -5.8,7.4 -3.9,1.1 -9,-2.8 -2.6,-2.8"
            fill="#E8BA46"
            strokeWidth="1"
          />
        </g>
      );
  }
}

function ClassicalFigure({
  x,
  y,
  pose = 'standing',
  robe = 'red',
  hat = false,
}: {
  x: number;
  y: number;
  pose?: 'standing' | 'kneeling' | 'seated';
  robe?: 'red' | 'blue' | 'gold';
  hat?: boolean;
}) {
  const robeFill =
    robe === 'blue' ? 'url(#rwsRobeBlue)' : robe === 'gold' ? '#E8BA46' : 'url(#rwsRobeRed)';

  if (pose === 'kneeling') {
    return (
      <g transform={`translate(${x}, ${y})`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="0" cy="-24" r="7" fill="#F0C6A2" strokeWidth="1.2" />
        <path d="M-7 -26 Q0 -34 7 -26" fill="#5D3A1F" strokeWidth="1.1" />
        <path d="M-12 12 L-7 -14 L8 -14 L15 10 L2 18 Z" fill={robeFill} strokeWidth="1.3" />
      </g>
    );
  }
  if (pose === 'seated') {
    return (
      <g transform={`translate(${x}, ${y})`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <rect x="-26" y="-38" width="52" height="66" rx="4" fill="url(#rwsStone)" strokeWidth="1.3" />
        <circle cx="0" cy="-26" r="8" fill="#F0C6A2" strokeWidth="1.2" />
        <path d="M-17 28 L-11 -14 L11 -14 L17 28 Z" fill={robeFill} strokeWidth="1.4" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x}, ${y})`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="0" cy="-34" r="7.5" fill="#F0C6A2" strokeWidth="1.2" />
      {hat ? (
        <path d="M-8 -36 Q0 -48 8 -36 L10 -34 H-10 Z" fill="#C93B2B" strokeWidth="1.1" />
      ) : (
        <path d="M-7.5 -36 Q0 -45 7.5 -36" fill="#5D3A1F" strokeWidth="1.1" />
      )}
      <path d="M-14 26 L-8 -22 L8 -22 L14 26 Z" fill={robeFill} strokeWidth="1.3" />
    </g>
  );
}

function ScenicLandscape({ suit, storm = false }: { suit: TarotSuit; storm?: boolean }) {
  switch (suit) {
    case 'wands':
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 166 L54 134 L102 158 L150 124 L200 160 V240 H0 Z" fill="#D5B26B" strokeWidth="1.2" />
          <path d="M0 194 Q100 178 200 194 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
        </g>
      );
    case 'cups':
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          <path d="M0 176 Q100 162 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          <ellipse cx="100" cy="212" rx="88" ry="20" fill="url(#rwsSea)" strokeWidth="1.2" />
        </g>
      );
    case 'swords':
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill={storm ? 'url(#rwsSkyStorm)' : 'url(#rwsSkyDawn)'} stroke="none" />
          <path d="M18 44 Q58 28 96 42 Q134 26 178 44" fill="none" stroke="#EAECEF" strokeWidth="2.4" />
          <path d="M0 172 L56 146 L106 168 L152 140 L200 170 V240 H0 Z" fill="#929FA8" strokeWidth="1.2" />
          <path d="M0 198 Q100 184 200 198 V240 H0 Z" fill="#7D8C78" strokeWidth="1.2" />
        </g>
      );
    case 'pentacles':
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 166 Q68 140 120 158 Q162 170 200 148 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
        </g>
      );
  }
}

export const MinorArcanaArt: React.FC<MinorArtProps> = ({ suit, number }) => {
  // 1 = Ace (Cloud + Emerging Hand + Grand Emblem + Landscape)
  if (number === 1) {
    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <ScenicLandscape suit={suit} />
        <path
          d="M12 108 Q36 86 64 98 Q82 82 100 96 L98 124 Q60 132 12 118 Z"
          fill="#E5E9ED"
          strokeWidth="1.3"
        />
        <SuitEmblem suit={suit} x={100} y={108} scale={2.1} />
        {suit === 'swords' && (
          <g>
            <path d="M84 40 L90 26 L100 34 L110 26 L116 40 Z" fill="#E8BA46" strokeWidth="1.2" />
            <path d="M74 44 Q100 56 126 44" fill="none" stroke="#4D7D39" strokeWidth="3" />
          </g>
        )}
      </g>
    );
  }

  // Court cards (11=Page, 12=Knight, 13=Queen, 14=King)
  if (number >= 11) {
    const isKnight = number === 12;
    const isQueen = number === 13;
    const isKing = number === 14;
    const robe = suit === 'cups' ? 'blue' : suit === 'pentacles' ? 'gold' : 'red';

    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <ScenicLandscape suit={suit} />
        {isKnight ? (
          <g>
            <path
              d="M30 184 Q48 128 96 134 Q128 136 146 106 Q156 112 148 130 Q130 148 134 184 Z"
              fill={suit === 'wands' ? '#B86A35' : suit === 'cups' ? '#F3EEE3' : '#7D8691'}
              strokeWidth="1.5"
            />
            <path d="M48 184 L40 210 M84 184 L92 210 M126 180 L144 204" strokeWidth="2.5" />
            <circle cx="96" cy="86" r="9" fill="#9CA5B0" strokeWidth="1.3" />
            <path d="M88 76 Q102 58 118 70" fill="none" stroke="#C93B2B" strokeWidth="3.5" />
            <path d="M80 134 L86 98 L110 98 L114 134 Z" fill="#8C97A3" strokeWidth="1.4" />
            <SuitEmblem suit={suit} x={140} y={88} scale={1.15} angle={18} />
          </g>
        ) : (
          <g>
            <ClassicalFigure
              x={98}
              y={146}
              pose={isQueen || isKing ? 'seated' : 'standing'}
              robe={robe}
              hat={number === 11}
            />
            {isKing && (
              <path d="M84 106 L89 92 L98 100 L107 92 L112 106 Z" fill="#E8BA46" strokeWidth="1.2" />
            )}
            {isQueen && (
              <path d="M87 106 Q98 92 109 106 Z" fill="#E8BA46" strokeWidth="1.2" />
            )}
            <SuitEmblem suit={suit} x={136} y={124} scale={1.2} />
          </g>
        )}
      </g>
    );
  }

  // Classic RWS scenic narrative compositions for numbered Minor Arcana 2..10
  return (
    <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <ScenicLandscape suit={suit} storm={suit === 'swords' && (number === 3 || number === 5 || number === 10)} />

      {suit === 'wands' && number === 2 && (
        <g>
          <rect x="24" y="128" width="54" height="92" fill="url(#rwsStone)" strokeWidth="1.3" />
          <ClassicalFigure x={64} y={124} robe="red" hat />
          <circle cx="88" cy="110" r="8" fill="#68A4C4" strokeWidth="1.2" />
          <SuitEmblem suit="wands" x={38} y={114} scale={1.35} />
          <SuitEmblem suit="wands" x={150} y={118} scale={1.35} />
        </g>
      )}

      {suit === 'wands' && number === 3 && (
        <g>
          <ClassicalFigure x={68} y={148} robe="red" />
          <path d="M124 156 L136 134 L148 156 Z" fill="#FAF6EB" strokeWidth="1.1" />
          <SuitEmblem suit="wands" x={46} y={132} scale={1.2} />
          <SuitEmblem suit="wands" x={92} y={132} scale={1.2} />
          <SuitEmblem suit="wands" x={152} y={132} scale={1.2} />
        </g>
      )}

      {suit === 'wands' && number === 4 && (
        <g>
          <path d="M40 78 Q100 100 160 78" fill="none" stroke="#4D7D39" strokeWidth="5" />
          <path d="M40 78 Q100 100 160 78" fill="none" stroke="#E8BA46" strokeWidth="2" strokeDasharray="3 5" />
          <SuitEmblem suit="wands" x={44} y={124} scale={1.35} />
          <SuitEmblem suit="wands" x={72} y={130} scale={1.25} />
          <SuitEmblem suit="wands" x={128} y={130} scale={1.25} />
          <SuitEmblem suit="wands" x={156} y={124} scale={1.35} />
          <ClassicalFigure x={86} y={172} robe="red" />
          <ClassicalFigure x={116} y={172} robe="blue" />
        </g>
      )}

      {suit === 'cups' && number === 2 && (
        <g>
          <circle cx="100" cy="64" r="10" fill="#D95338" strokeWidth="1.2" />
          <line x1="100" y1="74" x2="100" y2="142" stroke="#E8BA46" strokeWidth="2.4" />
          <ClassicalFigure x={54} y={154} robe="blue" />
          <ClassicalFigure x={146} y={154} robe="red" />
          <SuitEmblem suit="cups" x={82} y={128} scale={1} />
          <SuitEmblem suit="cups" x={118} y={128} scale={1} />
        </g>
      )}

      {suit === 'cups' && number === 3 && (
        <g>
          <ClassicalFigure x={48} y={158} robe="red" />
          <ClassicalFigure x={100} y={152} robe="gold" />
          <ClassicalFigure x={152} y={158} robe="blue" />
          <SuitEmblem suit="cups" x={66} y={110} scale={0.95} />
          <SuitEmblem suit="cups" x={100} y={100} scale={0.95} />
          <SuitEmblem suit="cups" x={134} y={110} scale={0.95} />
        </g>
      )}

      {suit === 'cups' && number === 5 && (
        <g>
          <path d="M136 164 Q156 146 178 164" fill="none" stroke="#9A6F3A" strokeWidth="3" />
          <ClassicalFigure x={82} y={146} robe="blue" />
          <SuitEmblem suit="cups" x={48} y={178} scale={0.9} angle={78} />
          <SuitEmblem suit="cups" x={72} y={184} scale={0.9} angle={-75} />
          <SuitEmblem suit="cups" x={96} y={188} scale={0.9} angle={84} />
          <SuitEmblem suit="cups" x={122} y={148} scale={0.95} />
          <SuitEmblem suit="cups" x={144} y={148} scale={0.95} />
        </g>
      )}

      {suit === 'swords' && number === 3 && (
        <g>
          <path
            d="M100 166 C56 136, 52 88, 86 82 C96 80, 100 92, 100 96 C100 92, 104 80, 114 82 C148 88, 144 136, 100 166 Z"
            fill="#C93B2B"
            strokeWidth="1.6"
          />
          <SuitEmblem suit="swords" x={100} y={118} scale={1.5} />
          <SuitEmblem suit="swords" x={84} y={118} scale={1.35} angle={-34} />
          <SuitEmblem suit="swords" x={116} y={118} scale={1.35} angle={34} />
        </g>
      )}

      {suit === 'swords' && number === 10 && (
        <g>
          <circle cx="152" cy="136" r="24" fill="#F8D85B" strokeWidth="1.2" />
          <path d="M22 192 Q80 176 134 192" fill="#C93B2B" strokeWidth="1.4" />
          {Array.from({ length: 10 }, (_, idx) => (
            <SuitEmblem
              key={idx}
              suit="swords"
              x={40 + idx * 12}
              y={140 + (idx % 2) * 8}
              scale={0.85}
              angle={idx % 3 === 0 ? -8 : 6}
            />
          ))}
        </g>
      )}

      {suit === 'pentacles' && number === 10 && (
        <g>
          <path d="M32 204 V66 Q100 22 168 66 V204" fill="none" stroke="url(#rwsStone)" strokeWidth="6" />
          <ClassicalFigure x={64} y={164} robe="red" />
          <ClassicalFigure x={136} y={164} robe="blue" />
          {[
            [100, 56],
            [68, 86],
            [132, 86],
            [52, 118],
            [100, 114],
            [148, 118],
            [74, 148],
            [126, 148],
            [90, 178],
            [116, 178],
          ].map(([x, y], idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={y} scale={0.78} />
          ))}
        </g>
      )}

      {/* Rich full-color scene + figure + emblems for remaining Minor Arcana */}
      {!(
        (suit === 'wands' && (number === 2 || number === 3 || number === 4)) ||
        (suit === 'cups' && (number === 2 || number === 3 || number === 5)) ||
        (suit === 'swords' && (number === 3 || number === 10)) ||
        (suit === 'pentacles' && number === 10)
      ) && (
        <g>
          <ClassicalFigure
            x={100}
            y={156}
            pose={number === 4 || number === 9 ? 'seated' : 'standing'}
            robe={suit === 'cups' ? 'blue' : suit === 'pentacles' ? 'gold' : 'red'}
          />
          {Array.from({ length: number }, (_, idx) => {
            const cols = number <= 4 ? 2 : 3;
            const row = Math.floor(idx / cols);
            const col = idx % cols;
            const xSpread = cols === 2 ? (col === 0 ? 48 : 152) : col === 0 ? 44 : col === 1 ? 100 : 156;
            const yPos = 54 + row * 46 + (col === 1 ? -10 : 0);
            return (
              <SuitEmblem
                key={idx}
                suit={suit}
                x={xSpread}
                y={yPos}
                scale={number <= 5 ? 0.96 : 0.78}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
