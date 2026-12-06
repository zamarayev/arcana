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
          <rect x="-2.4" y="-22" width="4.8" height="44" rx="1.6" fill="#9A6F3A" strokeWidth="1.2" />
          <line x1="-0.8" y1="-16" x2="-0.8" y2="16" stroke="#6E4720" strokeWidth="0.7" />
          <path d="M2.4 -10 C9 -15, 12 -8, 2.4 -4 Z" fill="#5A8F49" strokeWidth="0.9" />
          <path d="M-2.4 2 C-9 -3, -12 4, -2.4 8 Z" fill="#5A8F49" strokeWidth="0.9" />
          <path d="M2.4 12 C8 8, 10 14, 2.4 17 Z" fill="#5A8F49" strokeWidth="0.9" />
        </g>
      );
    case 'cups':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-10 -12 H10 C10 1, 5 7, 0 7 C-5 7, -10 1, -10 -12 Z" fill="#E8BA46" strokeWidth="1.2" />
          <path d="M-7 -9 H7" stroke="#F8E496" strokeWidth="1.2" />
          <rect x="-2" y="7" width="4" height="8" fill="#D49B38" strokeWidth="1.1" />
          <path d="M-8 16 H8 L6 13 H-6 Z" fill="#E8BA46" strokeWidth="1.1" />
        </g>
      );
    case 'swords':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -24 L3 -14 L2.2 10 L-2.2 10 L-3 -14 Z" fill="#CFD8E1" strokeWidth="1.1" />
          <line x1="0" y1="-22" x2="0" y2="10" stroke="#7A8694" strokeWidth="0.8" />
          <path d="M-9 9 Q0 13 9 9 L8 12 Q0 15 -8 12 Z" fill="#E8BA46" strokeWidth="1" />
          <rect x="-1.5" y="12" width="3" height="7" fill="#7A5226" strokeWidth="0.9" />
          <circle cx="0" cy="20" r="2.2" fill="#E8BA46" strokeWidth="1" />
        </g>
      );
    case 'pentacles':
      return (
        <g transform={transform} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="12.5" fill="#E8BA46" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="9.6" fill="#F4D77B" strokeWidth="0.9" />
          <polygon
            points="0,-8.5 2.4,-2.6 8.5,-2.6 3.7,1 5.5,7 0,3.4 -5.5,7 -3.7,1 -8.5,-2.6 -2.4,-2.6"
            fill="#E8BA46"
            strokeWidth="0.95"
          />
        </g>
      );
  }
}

function WoodcutHead({
  cx,
  cy,
  hair = '#6B4226',
  beard = false,
  capColor,
  crown = false,
}: {
  cx: number;
  cy: number;
  hair?: string;
  beard?: boolean;
  capColor?: string;
  crown?: boolean;
}) {
  return (
    <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <path
        d={`M${cx - 6.5} ${cy - 1} C${cx - 6.5} ${cy + 6}, ${cx - 3.5} ${cy + 9}, ${cx} ${cy + 9} C${cx + 3.5} ${cy + 9}, ${cx + 6.5} ${cy + 6}, ${cx + 6.5} ${cy - 1} C${cx + 6.5} ${cy - 7}, ${cx - 6.5} ${cy - 7}, ${cx - 6.5} ${cy - 1} Z`}
        fill="#F0C6A2"
        strokeWidth="1.1"
      />
      <path
        d={`M${cx - 7.5} ${cy - 1} C${cx - 8} ${cy - 8}, ${cx - 3} ${cy - 10}, ${cx} ${cy - 9} C${cx + 4} ${cy - 10}, ${cx + 8} ${cy - 8}, ${cx + 7.5} ${cy - 1} C${cx + 4} ${cy - 5}, ${cx - 4} ${cy - 5}, ${cx - 7.5} ${cy - 1} Z`}
        fill={hair}
        strokeWidth="1"
      />
      <circle cx={cx - 2.4} cy={cy - 0.5} r="0.7" fill={INK} stroke="none" />
      <circle cx={cx + 2.4} cy={cy - 0.5} r="0.7" fill={INK} stroke="none" />
      <path d={`M${cx} ${cy - 0.5} L${cx - 0.5} ${cy + 2.5} L${cx + 0.8} ${cy + 2.8}`} fill="none" strokeWidth="0.8" />
      <path d={`M${cx - 1.8} ${cy + 5} Q${cx} ${cy + 6} ${cx + 1.8} ${cy + 5}`} fill="none" strokeWidth="0.8" />
      {beard && (
        <path
          d={`M${cx - 6} ${cy + 3} C${cx - 5.5} ${cy + 12}, ${cx - 1.5} ${cy + 16}, ${cx} ${cy + 17} C${cx + 1.5} ${cy + 16}, ${cx + 5.5} ${cy + 12}, ${cx + 6} ${cy + 3} Z`}
          fill={hair}
          strokeWidth="1"
        />
      )}
      {capColor && (
        <path d={`M${cx - 8} ${cy - 4} C${cx - 6} ${cy - 14}, ${cx + 6} ${cy - 14}, ${cx + 8} ${cy - 4} Z`} fill={capColor} strokeWidth="1" />
      )}
      {crown && (
        <path
          d={`M${cx - 8} ${cy - 6} L${cx - 5} ${cy - 15} L${cx} ${cy - 10} L${cx + 5} ${cy - 15} L${cx + 8} ${cy - 6} Z`}
          fill="#E8BA46"
          strokeWidth="1"
        />
      )}
    </g>
  );
}

function DrapedFigure({
  x,
  y,
  robe = 'red',
  hair = '#6B4226',
  beard = false,
  capColor,
  crown = false,
  cloakColor,
}: {
  x: number;
  y: number;
  robe?: 'red' | 'blue' | 'gold' | 'green' | 'white';
  hair?: string;
  beard?: boolean;
  capColor?: string;
  crown?: boolean;
  cloakColor?: string;
}) {
  const robeFill =
    robe === 'blue'
      ? 'url(#rwsRobeBlue)'
      : robe === 'gold'
      ? '#E8BA46'
      : robe === 'green'
      ? '#4D7D39'
      : robe === 'white'
      ? '#F4EFE2'
      : 'url(#rwsRobeRed)';

  return (
    <g transform={`translate(${x}, ${y})`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      {cloakColor && (
        <path d="M-15 26 C-15 2, -10 -16, -6 -22 H6 C10 -16, 15 2, 15 26 Z" fill={cloakColor} strokeWidth="1.2" />
      )}
      <path d="M-12 28 C-10 4, -8 -14, -7 -21 H7 C8 -14, 10 4, 12 28 Z" fill={robeFill} strokeWidth="1.3" />
      <path d="M-4 -14 C-5 4, -6 16, -6 26 M4 -14 C5 4, 6 16, 6 26" fill="none" strokeWidth="0.85" />
      <WoodcutHead cx={0} cy={-31} hair={hair} beard={beard} capColor={capColor} crown={crown} />
    </g>
  );
}

function CourtScene({ suit, rank }: { suit: TarotSuit; rank: number }) {
  const sky = suit === 'cups' ? 'url(#rwsSkyBlue)' : suit === 'swords' ? 'url(#rwsSkyDawn)' : 'url(#rwsSkyYellow)';
  const ground = suit === 'cups' ? 'url(#rwsSea)' : 'url(#rwsMeadow)';
  const robe: 'red' | 'blue' | 'gold' | 'green' =
    suit === 'cups' ? 'blue' : suit === 'pentacles' ? 'green' : suit === 'swords' ? 'blue' : 'red';

  if (rank === 11) {
    // Page standing outdoors admiring emblem
    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <rect x="0" y="0" width="200" height="240" fill={sky} stroke="none" />
        <path d="M0 170 L60 144 L126 162 L200 138 V240 H0 Z" fill={ground} strokeWidth="1.2" />
        {suit === 'wands' && <path d="M22 174 L58 148 L96 174 Z" fill="#D5B26B" strokeWidth="1.1" />}
        <DrapedFigure x={88} y={162} robe={robe} capColor="#C93B2B" cloakColor={suit === 'wands' ? '#E8BA46' : undefined} />
        <SuitEmblem suit={suit} x={136} y={122} scale={1.25} />
      </g>
    );
  }

  if (rank === 12) {
    // Knight on armored horse
    const horseColor = suit === 'cups' ? '#F4F0E5' : suit === 'pentacles' ? '#2A292E' : suit === 'wands' ? '#C46835' : '#EDEAE0';
    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <rect x="0" y="0" width="200" height="240" fill={sky} stroke="none" />
        <path d="M0 176 Q100 160 200 176 V240 H0 Z" fill={suit === 'wands' ? '#D5B26B' : 'url(#rwsMeadow)'} strokeWidth="1.2" />
        {/* Horse */}
        <path
          d="M28 192 C34 152, 56 132, 92 134 C118 136, 134 114, 146 98 C156 102, 160 116, 148 130 C134 146, 132 168, 136 196 L122 196 C116 174, 108 172, 94 176 L88 214 L76 214 L76 178 C60 178, 52 194, 42 214 L30 212 Z"
          fill={horseColor}
          strokeWidth="1.5"
        />
        {/* Armored knight */}
        <path d="M78 138 C80 114, 84 98, 90 94 H108 C112 98, 114 114, 116 138 Z" fill="#8C97A3" strokeWidth="1.4" />
        <path d="M90 74 C96 60, 112 60, 118 72" fill="none" stroke="#C93B2B" strokeWidth="4" />
        <circle cx="98" cy="84" r="8.5" fill="#9CA5B0" strokeWidth="1.3" />
        <SuitEmblem suit={suit} x={144} y={84} scale={1.15} angle={suit === 'swords' ? 24 : 10} />
      </g>
    );
  }

  // Bespoke 1909 RWS woodcut & watercolor illustration for Queen of Pentacles
  if (suit === 'pentacles' && rank === 13) {
    const roses: Array<[number, number, number]> = [
      [28, 126, 0.92],
      [34, 88, 0.98],
      [50, 56, 1.05],
      [76, 34, 1.02],
      [108, 28, 1.08],
      [140, 36, 1.0],
      [164, 60, 1.04],
      [174, 96, 0.95],
      [172, 134, 0.88],
    ];
    const leaves: Array<[number, number, number]> = [
      [22, 144, -40], [26, 108, -25], [38, 72, -15], [60, 44, 10],
      [92, 26, 30], [124, 30, 55], [154, 48, 80], [172, 80, 105],
      [178, 114, 115], [44, 110, 40], [58, 70, 55], [148, 74, -45],
    ];
    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id="qpSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5CF61" />
            <stop offset="55%" stopColor="#FBE58D" />
            <stop offset="100%" stopColor="#F4DC9A" />
          </linearGradient>
          <linearGradient id="qpMeadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8BB157" />
            <stop offset="55%" stopColor="#6B9440" />
            <stop offset="100%" stopColor="#567B33" />
          </linearGradient>
          <linearGradient id="qpStone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#D2C8B6" />
            <stop offset="55%" stopColor="#B5AA96" />
            <stop offset="100%" stopColor="#8F8575" />
          </linearGradient>
          <linearGradient id="qpRobe" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DA4835" />
            <stop offset="60%" stopColor="#B83021" />
            <stop offset="100%" stopColor="#831E15" />
          </linearGradient>
          <linearGradient id="qpCloak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#588A47" />
            <stop offset="60%" stopColor="#3E6B33" />
            <stop offset="100%" stopColor="#2A4C23" />
          </linearGradient>
          <radialGradient id="qpGold" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FCE786" />
            <stop offset="65%" stopColor="#E7B53F" />
            <stop offset="100%" stopColor="#BD8822" />
          </radialGradient>
        </defs>

        {/* Warm sky wash & soft watercolor clouds */}
        <rect x="0" y="0" width="200" height="240" fill="url(#qpSky)" stroke="none" />
        <path d="M10 38 Q42 26 74 40 Q106 28 144 42 Q174 34 196 46 V0 H0 V40 Z" fill="#F2C85B" opacity="0.45" stroke="none" />

        {/* Distant alpine mountains & cypress silhouette */}
        <path d="M0 132 L28 110 L56 124 L86 108 L120 126 L156 104 L184 118 L200 112 V164 H0 Z" fill="#8D9BB2" strokeWidth="1" />
        <path d="M28 110 L36 126 M86 108 L94 128 M156 104 L164 124" fill="none" stroke="#5D6B82" strokeWidth="0.8" />
        <path d="M0 144 Q64 134 128 144 Q166 136 200 146 V174 H0 Z" fill="#6F8C48" strokeWidth="1" />

        {/* Lush meadow & winding stream */}
        <path d="M0 158 Q96 146 200 158 V240 H0 Z" fill="url(#qpMeadow)" strokeWidth="1.2" />
        <path d="M8 158 C22 174, 4 196, 22 238 L42 238 C24 196, 38 174, 24 156 Z" fill="#5D94BC" strokeWidth="1" />
        <path d="M16 174 Q24 182 18 194 M22 206 Q30 218 26 232" fill="none" stroke="#BCE0F5" strokeWidth="0.9" />

        {/* Arching rose bower trellis & dense foliage */}
        <path
          d="M20 184 C12 96, 40 24, 102 20 C166 16, 192 90, 182 184"
          fill="none"
          stroke="#2E4E24"
          strokeWidth="15"
        />
        <path
          d="M22 184 C14 96, 42 26, 102 22 C164 18, 190 90, 180 184"
          fill="none"
          stroke="#4F7F3A"
          strokeWidth="10"
        />
        {leaves.map(([lx, ly, angle], idx) => (
          <g key={idx} transform={`translate(${lx}, ${ly}) rotate(${angle})`}>
            <path d="M0 -8 C5 -4, 5 4, 0 8 C-5 4, -5 -4, 0 -8 Z" fill={idx % 2 === 0 ? '#5D9143' : '#426B2F'} strokeWidth="0.85" />
            <line x1="0" y1="-6" x2="0" y2="6" strokeWidth="0.6" />
          </g>
        ))}
        {roses.map(([rx, ry, sc], idx) => (
          <g key={idx} transform={`translate(${rx}, ${ry}) scale(${sc})`}>
            <circle cx="0" cy="0" r="7.2" fill="#B82C20" strokeWidth="1" />
            <path d="M-4 -2 C-2 -6, 4 -6, 5 -1 C5 4, -2 6, -5 2 C-6 0, -4 -3, -1 -2 C2 -2, 2 2, -1 2" fill="#E35949" strokeWidth="0.85" />
            <circle cx="0" cy="0" r="1.4" fill="#8C1A12" strokeWidth="0.6" />
          </g>
        ))}

        {/* Carved stone throne with plinth, niche, cherubs & ram-head armrest */}
        <path d="M56 196 H156 L160 212 H52 Z" fill="url(#qpStone)" strokeWidth="1.4" />
        <path d="M60 184 H150 V196 H60 Z" fill="#C4BAA7" strokeWidth="1.3" />
        {/* Throne backrest */}
        <path d="M58 68 H134 V184 H58 Z" fill="url(#qpStone)" strokeWidth="1.5" />
        <path d="M64 74 H128 V178 H64 Z" fill="#A99F8C" strokeWidth="1" />
        <path d="M70 84 Q96 72 122 84 V172 H70 Z" fill="#9A907E" strokeWidth="0.9" />
        {/* Carved fruit & winged relief */}
        <circle cx="75" cy="94" r="5" fill="#D59D3B" strokeWidth="0.9" />
        <circle cx="117" cy="94" r="5" fill="#D59D3B" strokeWidth="0.9" />
        <path d="M60 184 V72 M64 114 H70 M64 146 H70" fill="none" strokeWidth="0.7" opacity="0.6" />
        {/* Throne armrest + sculpted ram-head volute */}
        <path d="M112 134 H152 V184 H116 Z" fill="url(#qpStone)" strokeWidth="1.4" />
        <path d="M118 142 H144 V178 H118 Z" fill="#9F9583" strokeWidth="0.85" />
        <g transform="translate(148, 144)">
          <circle cx="0" cy="0" r="10.5" fill="#C7BDA9" strokeWidth="1.2" />
          <path d="M-4 -2 C-2 -8, 7 -6, 6 2 C5 7, -3 6, -2 1" fill="none" strokeWidth="1.2" />
          <path d="M4 -3 L9 2 L4 5" fill="#B5AA96" strokeWidth="1" />
          <circle cx="5" cy="0" r="0.8" fill={INK} stroke="none" />
        </g>

        {/* Queen's flowing crimson gown & drapery folds */}
        <path d="M72 188 C74 146, 80 108, 92 98 H120 C128 114, 136 154, 142 188 C120 194, 92 194, 72 188 Z" fill="url(#qpRobe)" strokeWidth="1.4" />
        <path d="M88 118 C86 146, 84 168, 82 188 M104 128 C102 152, 100 172, 100 190 M120 144 C122 162, 126 176, 130 188" fill="none" stroke="#5E140D" strokeWidth="0.95" />
        {/* Emerald-green cloak draped over shoulder and knees */}
        <path d="M68 188 C66 142, 76 106, 94 98 L108 103 C95 126, 92 158, 90 188 Z" fill="url(#qpCloak)" strokeWidth="1.35" />
        <path d="M92 186 C106 164, 126 162, 148 188 C132 196, 108 195, 92 186 Z" fill="url(#qpCloak)" strokeWidth="1.3" />
        <path d="M78 134 C76 152, 76 170, 76 184 M106 174 Q122 172 138 184" fill="none" stroke="#223C1C" strokeWidth="0.9" />
        {/* Golden dress trim & shoe peek */}
        <path d="M98 188 L108 192 L100 195 Z" fill="#6E4424" strokeWidth="1" />

        {/* Queen's veil, chestnut hair, profile portrait & jeweled crown */}
        <path d="M88 73 C82 90, 82 104, 94 110 L110 102 C110 86, 104 74, 88 73 Z" fill="#F4EDE0" strokeWidth="1.2" />
        <path d="M86 84 Q90 96 86 106" fill="none" stroke="#C8BEA9" strokeWidth="0.9" />
        <path d="M94 78 C91 84, 91 92, 95 97 L102 95 C100 88, 100 82, 103 77 Z" fill="#6E4326" strokeWidth="1" />
        {/* Face profile looking gently down toward the pentacle */}
        <path
          d="M99 75 C107 75, 113 81, 113 87 L115 90 L113 92 C113 96, 110 99, 105 99 C100 99, 98 95, 98 88 Z"
          fill="#F2C8A4"
          strokeWidth="1.1"
        />
        <path d="M107 84 Q109.5 83 111.5 84.5" fill="none" strokeWidth="0.85" />
        <circle cx="109.5" cy="86" r="0.8" fill={INK} stroke="none" />
        <circle cx="107" cy="91" r="2.2" fill="#E39784" opacity="0.45" stroke="none" />
        <path d="M110 94.5 Q111.5 95 112.5 94.2" fill="none" stroke="#9A483A" strokeWidth="0.85" />
        {/* Ornate golden crown with ruby & leaf tips */}
        <path d="M91 75 L92 63 L98 69 L103 60 L108 69 L114 64 L113 75 Z" fill="url(#qpGold)" strokeWidth="1.15" />
        <circle cx="103" cy="70" r="1.5" fill="#C93B2B" strokeWidth="0.6" />

        {/* Graceful arms & hands cradling beveled Golden Pentacle */}
        <path d="M100 108 C104 122, 112 132, 124 134" fill="none" stroke="#B83021" strokeWidth="7" />
        <path d="M100 108 C104 122, 112 132, 124 134" fill="none" strokeWidth="1.1" />
        <g transform="translate(136, 127)">
          <circle cx="0" cy="0" r="18" fill="url(#qpGold)" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="14.2" fill="#FBE588" strokeWidth="1" />
          <polygon
            points="0,-12.5 3.5,-3.8 12.5,-3.8 5.4,1.5 8.1,10.2 0,5 -8.1,10.2 -5.4,1.5 -12.5,-3.8 -3.5,-3.8"
            fill="url(#qpGold)"
            strokeWidth="1.15"
          />
          <circle cx="0" cy="0" r="14.2" fill="none" stroke="#9D6F1B" strokeWidth="0.6" strokeDasharray="2 2" />
        </g>
        {/* Left & right hands gently supporting coin */}
        <path d="M118 131 C122 136, 128 138, 134 136 C132 132, 126 129, 121 129 Z" fill="#F2C8A4" strokeWidth="1" />
        <path d="M142 137 C147 137, 152 134, 153 129 C149 128, 145 131, 142 134 Z" fill="#F2C8A4" strokeWidth="1" />

        {/* Leaping brown hare in bottom right grass */}
        <g transform="translate(160, 212)">
          <ellipse cx="-2" cy="8" rx="14" ry="3.5" fill="#3B5422" opacity="0.45" stroke="none" />
          <path d="M-10 3 C-4 -6, 6 -5, 11 1 C8 5, -4 6, -10 3 Z" fill="#A67647" strokeWidth="1.15" />
          <path d="M-8 3 L-13 8 M6 3 L12 7" fill="none" stroke="#8C6036" strokeWidth="2.2" />
          <circle cx="9.5" cy="-3.5" r="4.2" fill="#A67647" strokeWidth="1.1" />
          <ellipse cx="7.5" cy="-10.5" rx="1.6" ry="5" transform="rotate(-18 7.5 -10.5)" fill="#A67647" strokeWidth="0.95" />
          <ellipse cx="10.8" cy="-10" rx="1.5" ry="4.6" transform="rotate(6 10.8 -10)" fill="#B88757" strokeWidth="0.95" />
          <circle cx="-10.5" cy="2" r="2.4" fill="#F5EFE2" strokeWidth="0.85" />
          <circle cx="11" cy="-4.2" r="0.7" fill={INK} stroke="none" />
        </g>

        {/* Meadow grass tufts & golden/crimson wildflowers */}
        {[
          [48, 204], [64, 224], [84, 214], [108, 226], [130, 212], [180, 224],
        ].map(([gx, gy], idx) => (
          <path
            key={idx}
            d={`M${gx} ${gy} L${gx - 3} ${gy - 7} M${gx} ${gy} L${gx} ${gy - 8} M${gx} ${gy} L${gx + 3} ${gy - 6}`}
            fill="none"
            stroke="#2B491D"
            strokeWidth="0.9"
          />
        ))}
        {[
          [56, 214, '#F8DC68'], [78, 222, '#E86655'], [118, 216, '#F8DC68'], [140, 224, '#F5EFE2'],
        ].map(([fx, fy, color], idx) => (
          <circle key={idx} cx={Number(fx)} cy={Number(fy)} r="2.5" fill={String(color)} strokeWidth="0.75" />
        ))}
      </g>
    );
  }

  // Queen (13) or King (14) enthroned
  const isKing = rank === 14;
  return (
    <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <rect x="0" y="0" width="200" height="240" fill={sky} stroke="none" />
      <path d="M0 174 Q100 162 200 174 V240 H0 Z" fill={ground} strokeWidth="1.2" />
      {/* Carved stone throne */}
      <rect x="52" y="76" width="96" height="128" rx="6" fill="url(#rwsStone)" strokeWidth="1.5" />
      <rect x="60" y="84" width="80" height="112" fill="none" strokeWidth="0.9" />
      {/* Suit motifs on throne */}
      {suit === 'wands' && <circle cx="66" cy="96" r="5" fill="#F8D85B" strokeWidth="1" />}
      {suit === 'wands' && <circle cx="134" cy="96" r="5" fill="#F8D85B" strokeWidth="1" />}
      {suit === 'pentacles' && <circle cx="68" cy="96" r="6" fill="#C93B2B" strokeWidth="1" />}
      {suit === 'pentacles' && <circle cx="132" cy="96" r="6" fill="#C93B2B" strokeWidth="1" />}
      <DrapedFigure
        x={100}
        y={162}
        robe={robe}
        beard={isKing}
        crown
        hair={suit === 'wands' ? '#C47E2C' : '#5A3921'}
        cloakColor={suit === 'wands' ? '#E8BA46' : suit === 'swords' ? '#6F4478' : undefined}
      />
      <SuitEmblem suit={suit} x={142} y={128} scale={1.2} />
      {!isKing && suit === 'wands' && <circle cx="100" cy="192" r="9" fill="#27262A" strokeWidth="1.2" />}
    </g>
  );
}

export const MinorArcanaArt: React.FC<MinorArtProps> = ({ suit, number }) => {
  // 11..14 Court Cards
  if (number >= 11) {
    return <CourtScene suit={suit} rank={number} />;
  }

  // Aces (fallbacks for the 4 generated Ace artworks)
  if (number === 1) {
    return (
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
        <path d="M0 176 Q100 160 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
        <path d="M12 108 C32 86, 62 90, 96 98 L94 124 C60 130, 32 126, 12 118 Z" fill="#E5E9ED" strokeWidth="1.3" />
        <SuitEmblem suit={suit} x={100} y={108} scale={2.1} />
      </g>
    );
  }

  // ======================== WANDS (2..10) ========================
  if (suit === 'wands') {
    switch (number) {
      case 2: // Lord on parapet with globe overlooking sea & distant hills
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <rect x="0" y="146" width="200" height="94" fill="url(#rwsSea)" strokeWidth="1.2" />
            <path d="M0 154 L76 130 L132 152 L200 132 V176 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <rect x="14" y="128" width="66" height="112" fill="url(#rwsStone)" strokeWidth="1.4" />
            <DrapedFigure x={64} y={128} robe="red" capColor="#C93B2B" />
            <circle cx="94" cy="112" r="9.5" fill="#68A4C4" strokeWidth="1.2" />
            <SuitEmblem suit="wands" x={34} y={114} scale={1.35} />
            <SuitEmblem suit="wands" x={148} y={118} scale={1.35} />
          </g>
        );
      case 3: // Merchant on golden cliff watching 3 ships
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <rect x="0" y="128" width="200" height="112" fill="#E8BA46" strokeWidth="1.2" />
            <path d="M0 178 L86 154 L126 196 L112 240 H0 Z" fill="#C9A86A" strokeWidth="1.3" />
            {[124, 154, 174].map((x, idx) => (
              <g key={x} transform={`translate(${x}, ${142 + idx * 14})`}>
                <path d="M-10 4 H10 L7 9 H-7 Z" fill="#7A5226" strokeWidth="1" />
                <path d="M0 4 V-12 L8 -4 Z" fill="#FAF6EB" strokeWidth="0.9" />
              </g>
            ))}
            <DrapedFigure x={64} y={148} robe="red" cloakColor="#4D7D39" />
            <SuitEmblem suit="wands" x={40} y={136} scale={1.25} />
            <SuitEmblem suit="wands" x={88} y={136} scale={1.25} />
            <SuitEmblem suit="wands" x={116} y={148} scale={1.25} />
          </g>
        );
      case 4: // 4 wands with floral garland, celebrating couple, distant castle
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <path d="M0 166 Q100 152 200 166 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <rect x="78" y="128" width="44" height="36" fill="url(#rwsStone)" strokeWidth="1.2" />
            <path d="M36 74 C76 98, 124 98, 164 74" fill="none" stroke="#4D7D39" strokeWidth="6" />
            {[56, 84, 116, 144].map((x, i) => (
              <circle key={x} cx={x} cy={84 + (i === 1 || i === 2 ? 6 : 0)} r="4" fill="#C93B2B" strokeWidth="0.9" />
            ))}
            <SuitEmblem suit="wands" x={36} y={122} scale={1.35} />
            <SuitEmblem suit="wands" x={64} y={128} scale={1.25} />
            <SuitEmblem suit="wands" x={136} y={128} scale={1.25} />
            <SuitEmblem suit="wands" x={164} y={122} scale={1.35} />
            <DrapedFigure x={86} y={176} robe="red" />
            <DrapedFigure x={114} y={176} robe="blue" />
          </g>
        );
      case 5: // 5 youths sparring with raised wands
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 176 Q100 156 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <DrapedFigure x={42} y={164} robe="red" />
            <DrapedFigure x={76} y={156} robe="green" />
            <DrapedFigure x={112} y={168} robe="gold" />
            <DrapedFigure x={152} y={160} robe="blue" />
            <SuitEmblem suit="wands" x={54} y={114} scale={1.15} angle={38} />
            <SuitEmblem suit="wands" x={86} y={102} scale={1.15} angle={-28} />
            <SuitEmblem suit="wands" x={116} y={112} scale={1.15} angle={42} />
            <SuitEmblem suit="wands" x={144} y={108} scale={1.15} angle={-40} />
            <SuitEmblem suit="wands" x={100} y={86} scale={1.1} angle={84} />
          </g>
        );
      case 6: // Laureled rider on white horse with wreathed wand
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 176 Q100 162 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <path d="M44 196 C52 152, 82 142, 126 146 L140 198 L122 198 L114 176 H66 L56 198 Z" fill="#F4F0E5" strokeWidth="1.5" />
            <DrapedFigure x={94} y={124} robe="red" cloakColor="#4D7D39" />
            <SuitEmblem suit="wands" x={116} y={88} scale={1.25} angle={14} />
            <circle cx="122" cy="54" r="10" fill="none" stroke="#4D7D39" strokeWidth="3.5" />
            {[36, 56, 146, 168].map((x, idx) => (
              <SuitEmblem key={x} suit="wands" x={x} y={162 + (idx % 2) * 8} scale={0.9} angle={idx < 2 ? -12 : 12} />
            ))}
          </g>
        );
      case 7: // Defender on rocky crag fending off 6 wands
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 156 L116 140 L144 240 H0 Z" fill="#C9A86A" strokeWidth="1.3" />
            <DrapedFigure x={82} y={124} robe="green" />
            <SuitEmblem suit="wands" x={106} y={108} scale={1.25} angle={62} />
            {[36, 62, 96, 134, 158, 178].map((x, i) => (
              <SuitEmblem key={x} suit="wands" x={x} y={196 - (i % 2) * 14} scale={0.95} angle={-18 + i * 6} />
            ))}
          </g>
        );
      case 8: // 8 wands flying diagonally over green valley & winding river
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 168 Q100 148 200 168 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <path d="M24 236 Q78 206 116 212 Q156 218 192 184" fill="none" stroke="#4F8DB9" strokeWidth="6" />
            {Array.from({ length: 8 }, (_, idx) => (
              <SuitEmblem
                key={idx}
                suit="wands"
                x={36 + idx * 18}
                y={64 + idx * 11}
                scale={1.1}
                angle={48}
              />
            ))}
          </g>
        );
      case 9: // Bandaged guardian leaning on wand before 8 upright wands
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <path d="M0 176 Q100 160 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            {[24, 42, 60, 128, 146, 164, 180, 192].map((x) => (
              <SuitEmblem key={x} suit="wands" x={x} y={136} scale={1.25} />
            ))}
            <DrapedFigure x={94} y={154} robe="gold" capColor="#FAF6EB" />
            <SuitEmblem suit="wands" x={82} y={142} scale={1.3} />
          </g>
        );
      case 10: // Traveler carrying 10 heavy wands toward distant town
      default:
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <path d="M0 170 Q100 156 200 170 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <rect x="148" y="138" width="28" height="24" fill="url(#rwsStone)" strokeWidth="1.1" />
            <polygon points="144,138 162,124 180,138" fill="#C93B2B" strokeWidth="1.1" />
            <DrapedFigure x={82} y={168} robe="red" />
            {Array.from({ length: 10 }, (_, idx) => (
              <SuitEmblem
                key={idx}
                suit="wands"
                x={58 + (idx % 5) * 9}
                y={122 + Math.floor(idx / 5) * 8}
                scale={1.18}
                angle={22}
              />
            ))}
          </g>
        );
    }
  }

  // ======================== CUPS (2..10) ========================
  if (suit === 'cups') {
    switch (number) {
      case 2: // Fallback for generated Two of Cups
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 174 Q100 158 200 174 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <DrapedFigure x={54} y={164} robe="red" />
            <DrapedFigure x={146} y={164} robe="white" cloakColor="#3E78B2" />
            <SuitEmblem suit="cups" x={84} y={136} scale={1} />
            <SuitEmblem suit="cups" x={116} y={136} scale={1} />
          </g>
        );
      case 3: // 3 Maidens raising chalices in celebration
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 172 Q100 156 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <DrapedFigure x={48} y={166} robe="red" />
            <DrapedFigure x={100} y={160} robe="gold" />
            <DrapedFigure x={152} y={166} robe="white" />
            <SuitEmblem suit="cups" x={66} y={108} scale={0.95} />
            <SuitEmblem suit="cups" x={100} y={96} scale={0.95} />
            <SuitEmblem suit="cups" x={134} y={108} scale={0.95} />
          </g>
        );
      case 4: // Youth seated under tree, hand from cloud offering 4th cup
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M0 172 Q100 156 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <rect x="70" y="74" width="14" height="106" fill="#7A5226" strokeWidth="1.2" />
            <circle cx="76" cy="54" r="36" fill="#4D7D39" strokeWidth="1.3" />
            <DrapedFigure x={92} y={162} robe="red" />
            <path d="M16 96 C38 82, 54 90, 62 104 L20 112 Z" fill="#E5E9ED" strokeWidth="1.2" />
            <SuitEmblem suit="cups" x={58} y={106} scale={0.9} />
            <SuitEmblem suit="cups" x={120} y={182} scale={0.85} />
            <SuitEmblem suit="cups" x={144} y={184} scale={0.85} />
            <SuitEmblem suit="cups" x={168} y={182} scale={0.85} />
          </g>
        );
      case 5: // Cloaked mourner, 3 spilled cups, 2 upright cups, arched bridge & castle
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
            <path d="M0 172 Q100 158 200 172 V240 H0 Z" fill="#9FA38A" strokeWidth="1.2" />
            <path d="M126 154 Q152 134 178 154" fill="none" stroke="url(#rwsStone)" strokeWidth="5" />
            <rect x="156" y="114" width="28" height="32" fill="url(#rwsStone)" strokeWidth="1.1" />
            <DrapedFigure x={82} y={154} robe="blue" cloakColor="#27262A" />
            <SuitEmblem suit="cups" x={42} y={194} scale={0.85} angle={78} />
            <SuitEmblem suit="cups" x={68} y={198} scale={0.85} angle={-75} />
            <SuitEmblem suit="cups" x={94} y={202} scale={0.85} angle={84} />
            <SuitEmblem suit="cups" x={118} y={158} scale={0.9} />
            <SuitEmblem suit="cups" x={142} y={158} scale={0.9} />
          </g>
        );
      case 6: // Children exchanging lily-filled cup in village courtyard
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <rect x="16" y="88" width="46" height="84" fill="url(#rwsStone)" strokeWidth="1.2" />
            <path d="M0 172 Q100 158 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <DrapedFigure x={68} y={162} robe="gold" />
            <DrapedFigure x={130} y={166} robe="blue" />
            {[42, 98, 152, 60, 140, 174].map((x, idx) => (
              <SuitEmblem key={idx} suit="cups" x={x} y={idx < 3 ? 194 : 132} scale={0.78} />
            ))}
          </g>
        );
      case 7: // Dreamer looking at 7 chalices in clouds
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M18 110 C42 74, 158 74, 182 110 C158 144, 42 144, 18 110 Z" fill="#DDE4EC" strokeWidth="1.2" />
            {[
              [48, 72], [100, 62], [152, 72],
              [38, 114], [78, 118], [122, 118], [162, 114],
            ].map(([x, y], idx) => (
              <SuitEmblem key={idx} suit="cups" x={x} y={y} scale={0.78} />
            ))}
            <DrapedFigure x={64} y={196} robe="blue" cloakColor="#27262A" />
          </g>
        );
      case 8: // Pilgrim climbing rocky hill under crescent moon leaving 8 stacked cups
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="#3B5D8F" stroke="none" />
            <circle cx="152" cy="46" r="18" fill="#F8D85B" strokeWidth="1.2" />
            <path d="M0 166 L94 128 L168 158 L200 120 V240 H0 Z" fill="#6F7A82" strokeWidth="1.2" />
            <DrapedFigure x={136} y={148} robe="red" />
            {[32, 56, 80, 104, 128, 44, 68, 92].map((x, idx) => (
              <SuitEmblem key={idx} suit="cups" x={x} y={idx < 5 ? 196 : 168} scale={0.78} />
            ))}
          </g>
        );
      case 9: // Merchant seated smugly before arch of 9 golden cups
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <path d="M20 124 H180 V142 H20 Z" fill="#4676B0" strokeWidth="1.2" />
            {Array.from({ length: 9 }, (_, idx) => (
              <SuitEmblem key={idx} suit="cups" x={26 + idx * 18.5} y={108} scale={0.74} />
            ))}
            <DrapedFigure x={100} y={176} robe="white" capColor="#C93B2B" cloakColor="#C93B2B" />
          </g>
        );
      case 10: // Embracing couple under rainbow of 10 golden cups
      default:
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
            <path d="M18 112 C42 30, 158 30, 182 112" fill="none" stroke="#F8D85B" strokeWidth="14" />
            <path d="M24 112 C48 40, 152 40, 176 112" fill="none" stroke="#C93B2B" strokeWidth="4" />
            <path d="M0 170 Q100 154 200 170 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            {Array.from({ length: 10 }, (_, idx) => {
              const t = idx / 9;
              const angle = Math.PI * (1 - t);
              return (
                <SuitEmblem
                  key={idx}
                  suit="cups"
                  x={100 + Math.cos(angle) * 70}
                  y={96 - Math.sin(angle) * 56}
                  scale={0.62}
                />
              );
            })}
            <DrapedFigure x={72} y={168} robe="red" />
            <DrapedFigure x={104} y={168} robe="blue" />
          </g>
        );
    }
  }

  // ======================== SWORDS (2..10) ========================
  if (suit === 'swords') {
    switch (number) {
      case 2: // Blindfolded figure holding crossed swords before moonlit sea
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
            <path d="M148 36 A14 14 0 1 0 162 52 A10 10 0 1 1 148 36 Z" fill="#F8D85B" strokeWidth="1" />
            <rect x="0" y="142" width="200" height="98" fill="url(#rwsSea)" strokeWidth="1.2" />
            <rect x="52" y="164" width="96" height="44" fill="url(#rwsStone)" strokeWidth="1.3" />
            <DrapedFigure x={100} y={164} robe="white" capColor="#FAF6EB" />
            <SuitEmblem suit="swords" x={78} y={118} scale={1.35} angle={-28} />
            <SuitEmblem suit="swords" x={122} y={118} scale={1.35} angle={28} />
          </g>
        );
      case 3: // Fallback for generated Three of Swords
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyStorm)" stroke="none" />
            <path
              d="M100 166 C56 136, 52 88, 86 82 C96 80, 100 92, 100 96 C100 92, 104 80, 114 82 C148 88, 144 136, 100 166 Z"
              fill="#C93B2B"
              strokeWidth="1.5"
            />
            <SuitEmblem suit="swords" x={100} y={118} scale={1.45} />
            <SuitEmblem suit="swords" x={84} y={118} scale={1.3} angle={-34} />
            <SuitEmblem suit="swords" x={116} y={118} scale={1.3} angle={34} />
          </g>
        );
      case 4: // Resting knight on tomb beneath stained-glass window & 3 swords
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="#B5B0A3" stroke="none" />
            <rect x="26" y="24" width="44" height="58" rx="22" fill="#4F8DB9" strokeWidth="1.3" />
            <circle cx="48" cy="46" r="10" fill="#E8BA46" strokeWidth="1" />
            {[94, 122, 150].map((x) => (
              <SuitEmblem key={x} suit="swords" x={x} y={76} scale={1.1} angle={180} />
            ))}
            <rect x="26" y="156" width="148" height="44" fill="url(#rwsStone)" strokeWidth="1.4" />
            <path d="M36 156 L58 140 H156 L166 156 Z" fill="#E8BA46" strokeWidth="1.2" />
            <SuitEmblem suit="swords" x={100} y={180} scale={1.2} angle={90} />
          </g>
        );
      case 5: // Smirking victor holding 3 swords under storm clouds
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyStorm)" stroke="none" />
            <path d="M0 168 Q100 152 200 168 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <DrapedFigure x={68} y={148} robe="green" cloakColor="#C93B2B" />
            <DrapedFigure x={148} y={168} robe="blue" />
            <SuitEmblem suit="swords" x={54} y={112} scale={1.15} angle={-18} />
            <SuitEmblem suit="swords" x={84} y={112} scale={1.15} angle={14} />
            <SuitEmblem suit="swords" x={96} y={154} scale={1.1} angle={80} />
            <SuitEmblem suit="swords" x={132} y={198} scale={0.9} angle={110} />
            <SuitEmblem suit="swords" x={70} y={202} scale={0.9} angle={-105} />
          </g>
        );
      case 6: // Boat crossing water with 6 upright swords
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
            <rect x="0" y="132" width="200" height="108" fill="url(#rwsSea)" strokeWidth="1.2" />
            <path d="M34 182 H166 L150 208 H50 Z" fill="#9A6F3A" strokeWidth="1.4" />
            <DrapedFigure x={132} y={154} robe="green" />
            <DrapedFigure x={98} y={164} robe="blue" cloakColor="#C9C5B9" />
            {[46, 62, 78, 94, 110, 126].map((x) => (
              <SuitEmblem key={x} suit="swords" x={x} y={146} scale={0.95} angle={180} />
            ))}
          </g>
        );
      case 7: // Thief sneaking away with 5 swords from camp tents
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
            <path d="M0 172 Q100 156 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
            <polygon points="18,168 38,118 58,168" fill="#C93B2B" strokeWidth="1.2" />
            <polygon points="48,168 68,124 88,168" fill="#3E78B2" strokeWidth="1.2" />
            <DrapedFigure x={118} y={156} robe="red" capColor="#C93B2B" />
            {[96, 108, 120, 132, 144].map((x, idx) => (
              <SuitEmblem key={x} suit="swords" x={x} y={122} scale={0.9} angle={-16 + idx * 8} />
            ))}
            <SuitEmblem suit="swords" x={162} y={156} scale={0.95} />
            <SuitEmblem suit="swords" x={176} y={158} scale={0.95} />
          </g>
        );
      case 8: // Bound blindfolded figure ringed by 8 swords
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
            <rect x="18" y="88" width="28" height="44" fill="url(#rwsStone)" strokeWidth="1.1" />
            <path d="M0 172 Q100 156 200 172 V240 H0 Z" fill="#9E9882" strokeWidth="1.2" />
            <DrapedFigure x={100} y={162} robe="red" capColor="#FAF6EB" />
            {[36, 54, 72, 86, 114, 128, 146, 164].map((x, i) => (
              <SuitEmblem key={x} suit="swords" x={x} y={156 + (i % 2) * 8} scale={0.95} angle={180} />
            ))}
          </g>
        );
      case 9: // Sleepless night with 9 horizontal swords
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="#232126" stroke="none" />
            {Array.from({ length: 9 }, (_, idx) => (
              <SuitEmblem key={idx} suit="swords" x={100} y={24 + idx * 14} scale={1.15} angle={90} />
            ))}
            <rect x="24" y="156" width="152" height="64" fill="#C93B2B" strokeWidth="1.3" />
            <DrapedFigure x={78} y={154} robe="white" />
          </g>
        );
      case 10: // Fallen figure under dark storm clouds & golden dawn, 10 vertical swords
      default:
        return (
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="200" height="240" fill="#232126" stroke="none" />
            <rect x="0" y="128" width="200" height="36" fill="#F8D85B" stroke="none" />
            <path d="M0 162 Q100 150 200 162 V240 H0 Z" fill="url(#rwsSea)" strokeWidth="1.2" />
            <path d="M24 196 C54 180, 102 180, 134 196 L124 206 H34 Z" fill="#C93B2B" strokeWidth="1.3" />
            {Array.from({ length: 10 }, (_, idx) => (
              <SuitEmblem
                key={idx}
                suit="swords"
                x={38 + idx * 12}
                y={136 + (idx % 2) * 6}
                scale={0.85}
                angle={180}
              />
            ))}
          </g>
        );
    }
  }

  // ======================== PENTACLES (2..10) ========================
  switch (number) {
    case 2: // Dancing juggler with green infinity loop & tossing ships
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          <path d="M0 164 Q50 144 100 164 Q150 184 200 164 V240 H0 Z" fill="url(#rwsSea)" strokeWidth="1.2" />
          <DrapedFigure x={100} y={162} robe="red" capColor="#C93B2B" />
          <path
            d="M52 126 C52 86, 148 166, 148 126 C148 86, 52 166, 52 126 Z"
            fill="none"
            stroke="#4D7D39"
            strokeWidth="4.5"
          />
          <SuitEmblem suit="pentacles" x={52} y={114} scale={1.1} />
          <SuitEmblem suit="pentacles" x={148} y={138} scale={1.1} />
        </g>
      );
    case 3: // Mason consulting monk & nobleman inside gothic church arch
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="#B5B0A3" stroke="none" />
          <path d="M24 220 V74 Q100 18 176 74 V220" fill="none" stroke="url(#rwsStone)" strokeWidth="12" />
          <SuitEmblem suit="pentacles" x={100} y={56} scale={0.9} />
          <SuitEmblem suit="pentacles" x={74} y={76} scale={0.9} />
          <SuitEmblem suit="pentacles" x={126} y={76} scale={0.9} />
          <DrapedFigure x={54} y={164} robe="gold" />
          <DrapedFigure x={116} y={176} robe="red" />
          <DrapedFigure x={152} y={176} robe="blue" />
        </g>
      );
    case 4: // Crowned miser clutching pentacles before city
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
          <path d="M0 156 H42 V128 H64 V156 H140 V124 H168 V156 H200 V240 H0 Z" fill="#C7BEA9" strokeWidth="1.1" />
          <DrapedFigure x={100} y={154} robe="red" crown />
          <SuitEmblem suit="pentacles" x={100} y={72} scale={1} />
          <SuitEmblem suit="pentacles" x={100} y={142} scale={1.15} />
          <SuitEmblem suit="pentacles" x={66} y={204} scale={1} />
          <SuitEmblem suit="pentacles" x={134} y={204} scale={1} />
        </g>
      );
    case 5: // Two beggars in snow outside illuminated church window
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="#2C303D" stroke="none" />
          <path d="M84 18 H158 V126 H84 Z" fill="#E8BA46" strokeWidth="1.4" />
          {[
            [121, 44], [102, 72], [140, 72], [102, 102], [140, 102],
          ].map(([x, y], idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={y} scale={0.62} />
          ))}
          <rect x="0" y="180" width="200" height="60" fill="#EAECEF" strokeWidth="1.2" />
          <DrapedFigure x={68} y={168} robe="green" />
          <DrapedFigure x={122} y={170} robe="red" />
        </g>
      );
    case 6: // Generous merchant weighing coins for kneeling beggars
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          <path d="M0 176 Q100 162 200 176 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          {[42, 76, 124, 158, 56, 144].map((x, idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={idx < 4 ? 54 : 88} scale={0.78} />
          ))}
          <DrapedFigure x={100} y={154} robe="red" capColor="#C93B2B" />
          <DrapedFigure x={54} y={188} robe="blue" />
          <DrapedFigure x={146} y={188} robe="gold" />
        </g>
      );
    case 7: // Gardener leaning on hoe gazing at bush of 7 pentacles
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 174 Q100 158 200 174 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          <path d="M24 196 C22 104, 52 72, 92 78 C118 82, 122 132, 108 196 Z" fill="#4D7D39" strokeWidth="1.3" />
          {[
            [52, 92], [84, 96], [42, 126], [78, 128], [58, 160], [92, 158], [134, 188],
          ].map(([x, y], idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={y} scale={0.76} />
          ))}
          <DrapedFigure x={146} y={162} robe="blue" />
          <line x1="126" y1="124" x2="122" y2="198" stroke="#7A5226" strokeWidth="2.8" />
        </g>
      );
    case 8: // Apprentice hammering pentacles at wooden workbench
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          <path d="M0 174 Q100 158 200 174 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          <rect x="28" y="34" width="26" height="162" fill="#9A6F3A" strokeWidth="1.2" />
          {[54, 78, 102, 126, 150, 174].map((y, idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={41} y={y} scale={0.68} />
          ))}
          <DrapedFigure x={122} y={156} robe="blue" capColor="#3E78B2" />
          <rect x="82" y="164" width="84" height="36" fill="#9A6F3A" strokeWidth="1.3" />
          <SuitEmblem suit="pentacles" x={118} y={144} scale={0.76} />
          <SuitEmblem suit="pentacles" x={156} y={144} scale={0.76} />
        </g>
      );
    case 9: // Noblewoman in golden gown in lush vineyard with falcon
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 152 Q100 132 200 152 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          <DrapedFigure x={100} y={164} robe="gold" capColor="#C93B2B" />
          {[
            [38, 114], [62, 134], [38, 156], [62, 178],
            [144, 114], [168, 134], [144, 156], [168, 178], [154, 198],
          ].map(([x, y], idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={y} scale={0.74} />
          ))}
        </g>
      );
    case 10: // Elder patriarch under stone archway with family, dogs & 10 coins
    default:
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 174 Q100 158 200 174 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.2" />
          <path d="M26 216 V64 Q100 20 174 64 V216" fill="none" stroke="url(#rwsStone)" strokeWidth="12" />
          <DrapedFigure x={64} y={168} robe="red" beard />
          <DrapedFigure x={136} y={168} robe="blue" />
          {[
            [100, 52], [68, 84], [132, 84],
            [52, 118], [100, 112], [148, 118],
            [74, 148], [126, 148], [90, 182], [114, 182],
          ].map(([x, y], idx) => (
            <SuitEmblem key={idx} suit="pentacles" x={x} y={y} scale={0.76} />
          ))}
        </g>
      );
  }
};
