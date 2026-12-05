import React from 'react';

interface MajorArtProps {
  number: number;
}

const INK = '#1B1817';

/** Reusable woodcut-style head with facial features rather than a plain circle */
function EngravedHead({
  cx,
  cy,
  hairColor = '#6B4226',
  beard = false,
  veilColor,
}: {
  cx: number;
  cy: number;
  hairColor?: string;
  beard?: boolean;
  veilColor?: string;
}) {
  return (
    <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      {veilColor && (
        <path
          d={`M${cx - 12} ${cy + 14} C${cx - 14} ${cy - 4}, ${cx - 10} ${cy - 14}, ${cx} ${cy - 14} C${cx + 10} ${cy - 14}, ${cx + 14} ${cy - 4}, ${cx + 12} ${cy + 14} Z`}
          fill={veilColor}
          strokeWidth="1.2"
        />
      )}
      <path
        d={`M${cx - 8} ${cy - 2} C${cx - 8} ${cy + 7}, ${cx - 4} ${cy + 11}, ${cx} ${cy + 11} C${cx + 4} ${cy + 11}, ${cx + 8} ${cy + 7}, ${cx + 8} ${cy - 2} C${cx + 8} ${cy - 9}, ${cx - 8} ${cy - 9}, ${cx - 8} ${cy - 2} Z`}
        fill="#F0C6A2"
        strokeWidth="1.2"
      />
      {!veilColor && (
        <path
          d={`M${cx - 9} ${cy - 1} C${cx - 10} ${cy - 10}, ${cx - 4} ${cy - 12}, ${cx} ${cy - 11} C${cx + 5} ${cy - 12}, ${cx + 10} ${cy - 9}, ${cx + 9} ${cy - 1} C${cx + 6} ${cy - 6}, ${cx - 6} ${cy - 6}, ${cx - 9} ${cy - 1} Z`}
          fill={hairColor}
          strokeWidth="1.1"
        />
      )}
      {/* Eyes, nose, serene mouth */}
      <circle cx={cx - 3} cy={cy - 1} r="0.8" fill={INK} stroke="none" />
      <circle cx={cx + 3} cy={cy - 1} r="0.8" fill={INK} stroke="none" />
      <path d={`M${cx} ${cy - 1} L${cx - 0.6} ${cy + 3.2} L${cx + 1} ${cy + 3.5}`} fill="none" strokeWidth="0.9" />
      <path d={`M${cx - 2.2} ${cy + 6} Q${cx} ${cy + 7.2} ${cx + 2.2} ${cy + 6}`} fill="none" strokeWidth="0.9" />
      {beard && (
        <path
          d={`M${cx - 7.5} ${cy + 4} C${cx - 7} ${cy + 16}, ${cx - 2} ${cy + 20}, ${cx} ${cy + 22} C${cx + 2} ${cy + 20}, ${cx + 7} ${cy + 16}, ${cx + 7.5} ${cy + 4} Q${cx} ${cy + 9} ${cx - 7.5} ${cy + 4} Z`}
          fill="#EDEAE2"
          strokeWidth="1.1"
        />
      )}
    </g>
  );
}

export const MajorArcanaArt: React.FC<MajorArtProps> = ({ number }) => {
  switch (number) {
    case 4: // The Emperor — bearded king on carved ram throne, mountain ridges, armor & scarlet cloak
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="#E89A4B" stroke="none" />
          {/* Craggy ochre/crimson peaks */}
          <path d="M0 162 L38 98 L68 134 L126 70 L166 120 L200 94 V240 H0 Z" fill="#A95F3B" strokeWidth="1.3" />
          <path d="M22 146 L46 112 M136 108 L156 132" strokeWidth="1" opacity="0.6" />
          {/* Ornate limestone throne with ram carvings */}
          <path d="M40 54 H160 V222 H40 Z" fill="url(#rwsStone)" strokeWidth="1.5" />
          <path d="M48 62 H152 V214 H48 Z" fill="none" strokeWidth="0.9" />
          {/* Left & Right curled ram heads */}
          <path d="M38 78 C22 68, 22 46, 40 48 C48 48, 50 56, 42 58" fill="#B5AB99" strokeWidth="1.6" />
          <path d="M162 78 C178 68, 178 46, 160 48 C152 48, 150 56, 158 58" fill="#B5AB99" strokeWidth="1.6" />
          {/* Crimson royal mantle & draped folds */}
          <path d="M58 216 C62 146, 66 98, 76 86 L124 86 C134 98, 138 146, 142 216 Z" fill="url(#rwsRobeRed)" strokeWidth="1.5" />
          <path d="M76 92 C80 138, 72 178, 70 214 M124 92 C120 138, 128 178, 130 214" fill="none" strokeWidth="1" />
          {/* Steel leg greaves */}
          <path d="M84 148 H116 L112 204 H88 Z" fill="#7D8691" strokeWidth="1.2" />
          <path d="M100 148 V204 M86 168 H114" strokeWidth="1" />
          {/* Crown & bearded face */}
          <path d="M82 54 L86 34 L94 44 L100 32 L106 44 L114 34 L118 54 Z" fill="#E8BA46" strokeWidth="1.3" />
          <EngravedHead cx={100} cy={65} hairColor="#EAE6DC" beard />
          {/* Hands, golden orb & Ankh scepter */}
          <path d="M76 98 C66 108, 64 120, 62 128" fill="none" stroke="url(#rwsRobeRed)" strokeWidth="11" />
          <path d="M124 98 C134 108, 136 120, 138 128" fill="none" stroke="url(#rwsRobeRed)" strokeWidth="11" />
          <circle cx="62" cy="134" r="10" fill="#E8BA46" strokeWidth="1.3" />
          <path d="M52 134 H72 M62 124 V144" strokeWidth="0.9" />
          <line x1="138" y1="88" x2="138" y2="156" stroke="#E8BA46" strokeWidth="3" />
          <circle cx="138" cy="80" r="6" fill="none" stroke="#E8BA46" strokeWidth="2.4" />
          <line x1="129" y1="90" x2="147" y2="90" stroke="#E8BA46" strokeWidth="2.4" />
        </g>
      );

    case 5: // The Hierophant — carved grey sanctuary pillars, scarlet cope, triple tiara, kneeling monks, keys
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="#D5D0C3" stroke="none" />
          <rect x="12" y="10" width="28" height="206" fill="url(#rwsStone)" strokeWidth="1.4" />
          <rect x="160" y="10" width="28" height="206" fill="url(#rwsStone)" strokeWidth="1.4" />
          <path d="M12 36 H40 M160 36 H188 M22 50 V198 M174 50 V198" fill="none" strokeWidth="0.9" />
          {/* Stepped stone sanctuary */}
          <rect x="0" y="176" width="200" height="64" fill="#B5AA92" strokeWidth="1.3" />
          <line x1="0" y1="196" x2="200" y2="196" strokeWidth="1" />
          {/* Papal triple crown */}
          <path d="M88 46 C90 28, 95 16, 100 14 C105 16, 110 28, 112 46 Z" fill="#E8BA46" strokeWidth="1.3" />
          <path d="M89 39 H111 M91 31 H109 M94 23 H106" strokeWidth="1.1" />
          <EngravedHead cx={100} cy={58} hairColor="#D9D4C8" />
          {/* Scarlet & white pallium vestments */}
          <path d="M64 172 C68 122, 74 82, 82 72 L118 72 C126 82, 132 122, 136 172 Z" fill="url(#rwsRobeRed)" strokeWidth="1.5" />
          <path d="M90 72 H110 V172 H90 Z" fill="#F7F2E4" strokeWidth="1.2" />
          <path d="M95 92 H105 M95 114 H105 M95 136 H105" stroke="#C93B2B" strokeWidth="2.2" />
          <path d="M76 92 C78 126, 74 152, 72 170 M124 92 C122 126, 126 152, 128 170" fill="none" strokeWidth="1" />
          {/* Triple cross staff */}
          <line x1="56" y1="32" x2="56" y2="168" stroke="#E8BA46" strokeWidth="2.6" />
          <path d="M46 42 H66 M44 52 H68 M48 62 H64" stroke="#E8BA46" strokeWidth="2.2" />
          {/* Crossed gold & silver keys */}
          <g transform="translate(100,196)">
            <line x1="-18" y1="-14" x2="16" y2="14" stroke="#E8BA46" strokeWidth="3.2" />
            <line x1="18" y1="-14" x2="-16" y2="14" stroke="#D2D7DC" strokeWidth="3.2" />
            <circle cx="-18" cy="15" r="5" fill="none" stroke="#D2D7DC" strokeWidth="2" />
            <circle cx="18" cy="15" r="5" fill="none" stroke="#E8BA46" strokeWidth="2" />
          </g>
          {/* Two kneeling monks with tonsures */}
          <g>
            <circle cx="44" cy="184" r="7" fill="#F0C6A2" strokeWidth="1.2" />
            <path d="M37 183 Q44 176 51 183" fill="#4A3320" strokeWidth="1" />
            <path d="M24 238 C28 214, 34 194, 44 192 L60 198 C56 216, 54 228, 52 238 Z" fill="url(#rwsRobeRed)" strokeWidth="1.3" />
          </g>
          <g>
            <circle cx="156" cy="184" r="7" fill="#F0C6A2" strokeWidth="1.2" />
            <path d="M149 183 Q156 176 163 183" fill="#4A3320" strokeWidth="1" />
            <path d="M176 238 C172 214, 166 194, 156 192 L140 198 C144 216, 146 228, 148 238 Z" fill="#FAF6EB" strokeWidth="1.3" />
          </g>
        </g>
      );

    case 6: // The Lovers — radiant Angel Raphael with feathered wings over Adam & Eve in Eden
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          {/* Golden sunburst */}
          <circle cx="100" cy="46" r="42" fill="#F8D85B" strokeWidth="1.2" />
          {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(rad) * 42}
                y1={46 + Math.sin(rad) * 42}
                x2={100 + Math.cos(rad) * 58}
                y2={46 + Math.sin(rad) * 58}
                stroke="#F8D85B"
                strokeWidth="2.4"
              />
            );
          })}
          {/* Feathered purple wings & crimson robe */}
          <path d="M12 62 C38 28, 72 28, 96 58 C128 28, 162 28, 188 62 C156 80, 122 82, 106 68 C78 82, 44 80, 12 62 Z" fill="#8C59B5" strokeWidth="1.4" />
          <path d="M24 58 L64 50 M176 58 L136 50 M34 68 L74 58 M166 68 L126 58" fill="none" strokeWidth="0.9" />
          <path d="M84 74 C88 58, 112 58, 116 74 Z" fill="url(#rwsRobeRed)" strokeWidth="1.2" />
          <EngravedHead cx={100} cy={46} hairColor="#D49B38" />
          {/* Rolling green Eden meadow & distant mountain */}
          <path d="M0 174 Q100 156 200 174 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.3" />
          <path d="M72 174 L100 120 L128 174 Z" fill="#C97E56" strokeWidth="1.3" />
          {/* Tree of Knowledge with serpent & apples */}
          <path d="M26 204 C28 174, 28 148, 26 124 H38 C36 148, 36 174, 38 204 Z" fill="#7D522D" strokeWidth="1.3" />
          <path d="M32 132 C10 132, 6 98, 24 88 C32 82, 46 84, 52 94 C62 104, 54 132, 32 132 Z" fill="#4D7D39" strokeWidth="1.3" />
          {[22, 40, 32, 20].map((x, i) => (
            <circle key={i} cx={x} cy={98 + i * 7} r="3.5" fill="#C93B2B" strokeWidth="0.9" />
          ))}
          {/* Tree of Flame */}
          <path d="M162 204 C164 174, 164 148, 162 124 H174 C172 148, 172 174, 174 204 Z" fill="#7D522D" strokeWidth="1.3" />
          <path d="M148 116 C150 94, 164 78, 168 72 C172 78, 186 94, 188 116 C176 130, 160 130, 148 116 Z" fill="#E87A35" strokeWidth="1.3" />
          {/* Eve & Adam */}
          <EngravedHead cx={66} cy={136} hairColor="#B86E2E" />
          <path d="M56 226 C58 192, 58 164, 60 150 H74 C76 164, 76 192, 78 226 Z" fill="#F0C6A2" strokeWidth="1.3" />
          <EngravedHead cx={134} cy={136} hairColor="#5A3921" />
          <path d="M124 226 C126 192, 126 164, 128 150 H142 C144 164, 144 192, 146 226 Z" fill="#F0C6A2" strokeWidth="1.3" />
        </g>
      );

    case 7: // The Chariot — golden sky, walled city, starry canopy, armored warrior, winged sun disk, twin sphinxes
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          {/* Walled city & river */}
          <path d="M0 140 H32 V120 H48 V140 H152 V116 H172 V140 H200 V172 H0 Z" fill="#C7BEA9" strokeWidth="1.2" />
          <path d="M0 154 H200" stroke="#4F8DB9" strokeWidth="4" />
          {/* Starry blue canopy */}
          <rect x="42" y="18" width="116" height="34" fill="#2A5894" strokeWidth="1.4" />
          <path d="M42 22 C60 32, 140 32, 158 22" fill="none" stroke="#E8BA46" strokeWidth="1.2" />
          {[58, 78, 100, 122, 142].map((x, idx) => (
            <circle key={x} cx={x} cy={idx % 2 === 0 ? 34 : 42} r="2.2" fill="#FFF3B0" stroke="none" />
          ))}
          <line x1="48" y1="52" x2="48" y2="128" stroke="#8C592B" strokeWidth="3.2" />
          <line x1="152" y1="52" x2="152" y2="128" stroke="#8C592B" strokeWidth="3.2" />
          {/* Charioteer */}
          <path d="M88 60 L94 46 L100 54 L106 46 L112 60 Z" fill="#E8BA46" strokeWidth="1.2" />
          <EngravedHead cx={100} cy={70} hairColor="#5A3921" />
          <path d="M74 126 C78 102, 82 88, 86 84 H114 C118 88, 122 102, 126 126 Z" fill="#7D8894" strokeWidth="1.4" />
          <circle cx="84" cy="90" r="6" fill="#E8BA46" strokeWidth="1.1" />
          <circle cx="116" cy="90" r="6" fill="#E8BA46" strokeWidth="1.1" />
          {/* Carved stone chariot & winged solar disk */}
          <rect x="56" y="124" width="88" height="48" fill="url(#rwsStone)" strokeWidth="1.5" />
          <circle cx="100" cy="148" r="10" fill="#E8BA46" strokeWidth="1.2" />
          <path d="M66 148 C76 136, 86 136, 90 148 M110 148 C114 136, 124 136, 134 148" fill="none" stroke="#3E78B2" strokeWidth="2.6" />
          {/* Wheels */}
          <circle cx="48" cy="158" r="16" fill="#E8BA46" strokeWidth="1.4" />
          <circle cx="152" cy="158" r="16" fill="#E8BA46" strokeWidth="1.4" />
          {/* Ground & Black/White Sphinxes */}
          <rect x="0" y="172" width="200" height="68" fill="#D5BE84" strokeWidth="1.3" />
          <path d="M18 220 C24 198, 34 184, 46 184 C54 184, 58 192, 60 198 L88 200 L88 220 Z" fill="#27262A" strokeWidth="1.4" />
          <path d="M182 220 C176 198, 166 184, 154 184 C146 184, 142 192, 140 198 L112 200 L112 220 Z" fill="#F7F2E6" strokeWidth="1.4" />
        </g>
      );

    case 8: // Strength — golden sky, lush hills, white-robed woman, rose garland, tawny lion
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <path d="M0 172 Q100 154 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.3" />
          <path d="M140 162 L166 126 L192 162 Z" fill="#4672A8" strokeWidth="1.1" opacity="0.6" />
          {/* Infinity */}
          <path
            d="M84 30 C95 21, 109 25, 107 32 C105 39, 92 39, 84 30 C76 21, 63 25, 65 32 C67 39, 80 39, 84 30 Z"
            fill="none"
            strokeWidth="1.9"
          />
          {/* Lion body, mane & tail */}
          <path d="M98 118 C122 102, 152 106, 158 134 C164 162, 162 190, 154 206 L112 206 C108 174, 104 152, 98 142 Z" fill="#D98B38" strokeWidth="1.5" />
          <path d="M158 168 C178 160, 180 184, 164 196" fill="none" stroke="#B86B22" strokeWidth="3.2" />
          <path d="M104 122 C104 100, 138 98, 142 122 C144 142, 108 146, 104 122 Z" fill="#B85C20" strokeWidth="1.4" />
          <circle cx="118" cy="122" r="10" fill="#E6A94D" strokeWidth="1.1" />
          {/* Woman in pleated white robe */}
          <path d="M44 212 C56 146, 62 100, 68 82 H90 C96 112, 100 156, 104 212 Z" fill="#F8F4E8" strokeWidth="1.5" />
          <path d="M68 92 C66 138, 60 176, 58 210 M82 94 C84 138, 88 176, 90 210" fill="none" strokeWidth="1" />
          <EngravedHead cx={78} cy={65} hairColor="#8C592B" />
          {/* Gentle arms closing lion jaws + rose belt */}
          <path d="M84 96 C98 106, 108 116, 114 122" fill="none" stroke="#F0C6A2" strokeWidth="4.2" />
          <path d="M72 104 C92 134, 114 142, 134 146" fill="none" stroke="#3F6E2E" strokeWidth="3.2" strokeDasharray="4 3" />
        </g>
      );

    case 9: // The Hermit — snowy mountain crest, draped grey cloak, glowing lantern with 6-pointed star
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
          {/* Jagged snowy mountain peaks */}
          <path d="M0 240 L64 152 L114 190 L166 148 L200 182 V240 Z" fill="#8C99A6" strokeWidth="1.4" />
          <path d="M44 180 L64 152 L84 176 Z M148 168 L166 148 L184 172 Z" fill="#F4F6F8" strokeWidth="1" />
          <path d="M24 210 L54 176 M142 184 L172 206" strokeWidth="1" opacity="0.55" />
          {/* Radiant golden lantern light */}
          <circle cx="144" cy="96" r="34" fill="#FCE67E" fillOpacity="0.6" stroke="none" />
          {/* Flowing grey hooded cloak with drapery */}
          <path d="M56 198 C64 136, 68 78, 76 58 C88 38, 102 40, 112 58 C118 82, 122 140, 124 198 Z" fill="#8C939E" strokeWidth="1.5" />
          <path d="M78 78 C76 124, 72 162, 68 196 M106 82 C108 126, 110 162, 112 196" fill="none" strokeWidth="1" />
          <EngravedHead cx={94} cy={62} beard veilColor="#777E89" />
          {/* Tall wooden staff */}
          <line x1="60" y1="68" x2="50" y2="198" stroke="#8C5E2E" strokeWidth="3.4" />
          {/* Arm & star lantern */}
          <path d="M108 82 L144 82" stroke="#F0C6A2" strokeWidth="3.6" />
          <polygon points="132,88 156,88 162,120 126,120" fill="#F7DC59" strokeWidth="1.4" />
          <polygon points="144,93 151,110 137,110" fill="none" strokeWidth="1.1" />
          <polygon points="144,115 151,98 137,98" fill="none" strokeWidth="1.1" />
        </g>
      );

    case 11: // Justice — purple veil, stone pillars, crimson robe, green cloak, double-edged sword & scales
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <rect x="34" y="24" width="132" height="164" fill="#6F4478" strokeWidth="1.3" />
          <rect x="14" y="12" width="24" height="210" fill="url(#rwsStone)" strokeWidth="1.4" />
          <rect x="162" y="12" width="24" height="210" fill="url(#rwsStone)" strokeWidth="1.4" />
          <rect x="0" y="202" width="200" height="38" fill="#B9B2A2" strokeWidth="1.3" />
          {/* Crimson robe & green mantle */}
          <path d="M58 206 C64 146, 68 94, 76 76 H124 C132 94, 136 146, 142 206 Z" fill="url(#rwsRobeRed)" strokeWidth="1.5" />
          <path d="M68 88 C80 112, 94 122, 100 122 C106 122, 120 112, 132 88 L124 76 H76 Z" fill="#4D7D39" strokeWidth="1.3" />
          <path d="M84 126 C82 158, 78 184, 76 204 M116 126 C118 158, 122 184, 124 204" fill="none" strokeWidth="1" />
          {/* Gold crown & face */}
          <path d="M84 48 L90 32 L100 40 L110 32 L116 48 Z" fill="#E8BA46" strokeWidth="1.2" />
          <EngravedHead cx={100} cy={60} hairColor="#6B4226" />
          {/* Upright steel sword */}
          <path d="M56 26 L60 38 L59 124 H53 L52 38 Z" fill="#D2D7DC" strokeWidth="1.2" />
          <line x1="42" y1="124" x2="70" y2="124" stroke="#E8BA46" strokeWidth="3.2" />
          <rect x="54" y="124" width="4" height="14" fill="#E8BA46" strokeWidth="1" />
          {/* Golden scales */}
          <line x1="120" y1="98" x2="164" y2="98" stroke="#E8BA46" strokeWidth="2.4" />
          <path d="M120 98 L110 132 H130 Z M164 98 L154 132 H174 Z" fill="#E8BA46" fillOpacity="0.65" strokeWidth="1.1" />
        </g>
      );

    case 12: // The Hanged Man — living green-sprouting cross, crossed scarlet legs, blue tunic, radiant halo
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyDawn)" stroke="none" />
          {/* Living Tau beam with foliage */}
          <rect x="18" y="24" width="164" height="14" rx="2" fill="#9A6F3A" strokeWidth="1.5" />
          <path d="M36 24 C26 10, 42 8, 46 24 M164 24 C174 10, 158 8, 154 24" fill="#5A8F49" strokeWidth="1.2" />
          <line x1="100" y1="38" x2="100" y2="96" stroke="#9A6F3A" strokeWidth="3.2" />
          {/* Crossed scarlet leggings */}
          <path d="M98 42 L130 82 L100 108 M102 42 L100 108" fill="none" stroke="#C93B2B" strokeWidth="7.5" />
          <path d="M98 42 L130 82 L100 108 M102 42 L100 108" fill="none" strokeWidth="1.2" />
          {/* Blue tunic with drapery */}
          <path d="M78 106 H122 L112 158 H88 Z" fill="url(#rwsRobeBlue)" strokeWidth="1.5" />
          <path d="M88 128 L72 158 M112 128 L128 158" stroke="#C93B2B" strokeWidth="4.2" />
          {/* Golden halo & calm inverted face */}
          <circle cx="100" cy="176" r="28" fill="#F8D85B" strokeWidth="1.2" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(rad) * 20}
                y1={176 + Math.sin(rad) * 20}
                x2={100 + Math.cos(rad) * 34}
                y2={176 + Math.sin(rad) * 34}
                stroke="#F8D85B"
                strokeWidth="1.8"
              />
            );
          })}
          <circle cx="100" cy="176" r="10" fill="#F0C6A2" strokeWidth="1.3" />
          <path d="M90 174 C94 186, 106 186, 110 174" fill="#6B4226" strokeWidth="1" />
        </g>
      );

    case 14: // Temperance — red-winged angel pouring living water between chalices by iris pond
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyBlue)" stroke="none" />
          <circle cx="158" cy="46" r="18" fill="#F8D85B" strokeWidth="1.2" />
          <path d="M0 168 Q100 150 200 168 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.3" />
          <ellipse cx="64" cy="218" rx="56" ry="15" fill="url(#rwsSea)" strokeWidth="1.2" />
          {/* Feathered crimson wings */}
          <path d="M16 90 C46 48, 76 52, 96 86 C124 52, 154 48, 184 90 C150 112, 120 112, 106 98 C80 112, 50 112, 16 90 Z" fill="url(#rwsRobeRed)" strokeWidth="1.4" />
          <path d="M28 86 L68 78 M172 86 L132 78 M38 96 L78 88 M162 96 L122 88" fill="none" strokeWidth="0.9" />
          {/* Draped white angel robe */}
          <path d="M72 204 C78 148, 80 100, 84 80 H116 C120 100, 122 148, 128 204 Z" fill="#F8F4E8" strokeWidth="1.5" />
          <path d="M88 134 C86 164, 84 184, 82 202 M112 134 C114 164, 116 184, 118 202" fill="none" strokeWidth="1" />
          <polygon points="100,110 110,127 90,127" fill="#E87A35" strokeWidth="1.2" />
          <EngravedHead cx={100} cy={62} hairColor="#D49B38" />
          {/* Chalices & flowing stream */}
          <path d="M46 122 H68 L63 142 H51 Z" fill="#E8BA46" strokeWidth="1.3" />
          <path d="M132 146 H154 L149 166 H137 Z" fill="#E8BA46" strokeWidth="1.3" />
          <path d="M57 132 C84 114, 116 168, 143 152" fill="none" stroke="#6AC0EA" strokeWidth="4.5" />
        </g>
      );

    case 15: // The Devil — pitch black night, horned figure on altar pedestal, chained man & woman
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="#232126" stroke="none" />
          {/* Ribbed bat wings */}
          <path d="M14 72 C42 36, 72 44, 88 86 L82 132 L24 112 Z" fill="#5A534E" strokeWidth="1.4" />
          <path d="M186 72 C158 36, 128 44, 112 86 L118 132 L176 112 Z" fill="#5A534E" strokeWidth="1.4" />
          <path d="M24 88 L82 96 M176 88 L118 96 M32 104 L82 114 M168 104 L118 114" fill="none" strokeWidth="1" />
          {/* Stag horns & pentagram */}
          <path d="M88 62 C76 44, 70 40, 64 52 M112 62 C124 44, 130 40, 136 52" fill="none" stroke="#B8A98A" strokeWidth="3.4" />
          <circle cx="100" cy="76" r="10.5" fill="#8C7E6A" strokeWidth="1.3" />
          <path d="M80 144 C82 118, 84 98, 86 90 H114 C116 98, 118 118, 120 144 Z" fill="#6F6558" strokeWidth="1.4" />
          {/* Inverted flame */}
          <path d="M130 112 C134 98, 144 96, 148 116 Z" fill="#E87A35" strokeWidth="1.1" />
          {/* Black stone pedestal */}
          <rect x="62" y="144" width="76" height="28" fill="#46434A" strokeWidth="1.4" />
          {/* Chains & two chained figures */}
          <path d="M100 172 Q72 184 60 198 M100 172 Q128 184 140 198" fill="none" stroke="#C8C2B4" strokeWidth="2.2" strokeDasharray="4 3" />
          <EngravedHead cx={58} cy={196} hairColor="#5A3921" />
          <path d="M46 238 C48 220, 50 208, 52 206 H66 C68 208, 70 220, 72 238 Z" fill="#D5B28F" strokeWidth="1.3" />
          <EngravedHead cx={142} cy={196} hairColor="#5A3921" />
          <path d="M128 238 C130 220, 132 208, 134 206 H148 C150 208, 152 220, 154 238 Z" fill="#D5B28F" strokeWidth="1.3" />
        </g>
      );

    // Fallback SVG illustrations for the 12 cards that already have full generated images
    default:
      return (
        <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="200" height="240" fill="url(#rwsSkyYellow)" stroke="none" />
          <circle cx="100" cy="96" r="42" fill="#E8BA46" strokeWidth="1.5" />
          <path d="M0 172 Q100 156 200 172 V240 H0 Z" fill="url(#rwsMeadow)" strokeWidth="1.3" />
        </g>
      );
  }
};
