import React from 'react';

interface MajorArtProps {
  number: number;
}

export const MajorArcanaArt: React.FC<MajorArtProps> = ({ number }) => {
  switch (number) {
    case 0: // The Fool
      return (
        <g>
          {/* Radiant sun & distant peaks */}
          <circle cx="152" cy="46" r="14" fill="url(#goldGlow)" />
          <g stroke="#D2B982" strokeWidth="1.1" strokeOpacity="0.7">
            <line x1="152" y1="24" x2="152" y2="16" />
            <line x1="136" y1="30" x2="130" y2="24" />
            <line x1="130" y1="46" x2="122" y2="46" />
            <line x1="136" y1="62" x2="130" y2="68" />
            <line x1="168" y1="62" x2="174" y2="68" />
          </g>
          <path d="M22 150 L62 112 L94 142 L134 102 L178 150" fill="none" stroke="#77718D" strokeWidth="1.2" strokeOpacity="0.55" />
          {/* Cliff */}
          <path d="M22 162 L110 162 L132 190 L138 240 L22 240 Z" fill="#1E2034" stroke="#D2B982" strokeWidth="1.2" strokeOpacity="0.55" />
          <path d="M55 162 L78 188 L72 240" fill="none" stroke="#77718D" strokeWidth="1" strokeOpacity="0.4" />
          {/* Traveler figure */}
          <circle cx="96" cy="84" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M96 75 Q106 67 113 73" fill="none" stroke="#D2B982" strokeWidth="1.3" />
          <path d="M84 128 L92 94 L106 96 L112 132 Z" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          {/* Legs stepping forward */}
          <path d="M91 130 L82 162 M105 130 L114 159" stroke="#D2B982" strokeWidth="1.6" strokeLinecap="round" />
          {/* Staff & bundle */}
          <line x1="66" y1="86" x2="122" y2="116" stroke="#E5CFA0" strokeWidth="1.5" />
          <circle cx="67" cy="96" r="7" fill="#303044" stroke="#D2B982" strokeWidth="1.2" />
          {/* White rose in hand */}
          <circle cx="122" cy="111" r="4" fill="#F5F1F5" fillOpacity="0.9" stroke="#D2B982" strokeWidth="1" />
          {/* Little dog at cliff edge */}
          <path d="M116 158 Q121 148 128 152 L131 160 M122 158 L120 164" fill="none" stroke="#C9C5D0" strokeWidth="1.3" />
        </g>
      );

    case 1: // The Magician
      return (
        <g>
          {/* Lemniscate */}
          <path
            d="M100 44 C112 34, 126 38, 124 46 C122 54, 108 54, 100 44 C92 34, 78 38, 80 46 C82 54, 96 54, 100 44 Z"
            fill="none"
            stroke="#E5CFA0"
            strokeWidth="1.6"
          />
          {/* Floral arch */}
          <path d="M36 62 Q100 26 164 62" fill="none" stroke="#77718D" strokeWidth="1.2" strokeDasharray="3 4" />
          {/* Magician figure */}
          <circle cx="100" cy="70" r="9.5" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M82 138 L90 83 L110 83 L118 138 Z" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          {/* Raised right arm with wand, left pointing earth */}
          <path d="M90 88 L72 64" stroke="#D2B982" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="72" y1="64" x2="66" y2="42" stroke="#E5CFA0" strokeWidth="2" strokeLinecap="round" />
          <path d="M110 88 L128 118" stroke="#D2B982" strokeWidth="1.6" strokeLinecap="round" />
          {/* Altar table */}
          <rect x="42" y="144" width="116" height="12" rx="2" fill="#222438" stroke="#D2B982" strokeWidth="1.4" />
          <line x1="56" y1="156" x2="56" y2="210" stroke="#D2B982" strokeWidth="1.4" />
          <line x1="144" y1="156" x2="144" y2="210" stroke="#D2B982" strokeWidth="1.4" />
          {/* Four elemental tools on altar */}
          <line x1="56" y1="130" x2="64" y2="144" stroke="#E5CFA0" strokeWidth="1.6" />
          <path d="M78 134 H92 C92 141, 88 144, 85 144 C82 144, 78 141, 78 134 Z" fill="#D2B982" fillOpacity="0.25" stroke="#D2B982" strokeWidth="1.2" />
          <line x1="112" y1="128" x2="112" y2="144" stroke="#E5CFA0" strokeWidth="1.5" />
          <line x1="107" y1="140" x2="117" y2="140" stroke="#D2B982" strokeWidth="1.3" />
          <circle cx="136" cy="137" r="6" fill="#D2B982" fillOpacity="0.2" stroke="#D2B982" strokeWidth="1.2" />
          {/* Roses & lilies below */}
          <circle cx="72" cy="196" r="5" fill="none" stroke="#B8A6A0" strokeWidth="1.2" />
          <circle cx="100" cy="202" r="5" fill="none" stroke="#F5F1F5" strokeOpacity="0.7" strokeWidth="1.2" />
          <circle cx="128" cy="196" r="5" fill="none" stroke="#B8A6A0" strokeWidth="1.2" />
        </g>
      );

    case 2: // The High Priestess
      return (
        <g>
          {/* Twin pillars B & J */}
          <rect x="34" y="42" width="20" height="176" fill="#191B2B" stroke="#77718D" strokeWidth="1.4" />
          <rect x="146" y="42" width="20" height="176" fill="#2D2F48" stroke="#D2B982" strokeWidth="1.4" />
          <text x="44" y="138" textAnchor="middle" fill="#C9C5D0" fontSize="11" fontFamily="serif">B</text>
          <text x="156" y="138" textAnchor="middle" fill="#D2B982" fontSize="11" fontFamily="serif">J</text>
          {/* Veil with pomegranates */}
          <line x1="54" y1="56" x2="146" y2="56" stroke="#D2B982" strokeWidth="1.2" />
          <circle cx="70" cy="76" r="4" fill="#B8A6A0" fillOpacity="0.45" stroke="#D2B982" strokeWidth="0.9" />
          <circle cx="130" cy="76" r="4" fill="#B8A6A0" fillOpacity="0.45" stroke="#D2B982" strokeWidth="0.9" />
          <circle cx="68" cy="108" r="4" fill="#B8A6A0" fillOpacity="0.45" stroke="#D2B982" strokeWidth="0.9" />
          <circle cx="132" cy="108" r="4" fill="#B8A6A0" fillOpacity="0.45" stroke="#D2B982" strokeWidth="0.9" />
          {/* Crown of Isis */}
          <circle cx="100" cy="64" r="6" fill="url(#goldGlow)" />
          <path d="M84 60 Q92 70 100 69 Q108 70 116 60" fill="none" stroke="#E5CFA0" strokeWidth="1.4" />
          {/* Priestess */}
          <circle cx="100" cy="82" r="9" fill="#222438" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M74 192 L85 96 L115 96 L126 192 Z" fill="#252842" stroke="#D2B982" strokeWidth="1.5" />
          {/* TORA scroll */}
          <rect x="89" y="122" width="22" height="16" rx="2" fill="#171923" stroke="#E5CFA0" strokeWidth="1.2" />
          <line x1="94" y1="130" x2="106" y2="130" stroke="#D2B982" strokeWidth="1" />
          {/* Crescent moon at feet */}
          <path d="M112 204 A16 16 0 1 1 88 204 A13 13 0 1 0 112 204 Z" fill="#D2B982" fillOpacity="0.85" />
        </g>
      );

    case 3: // The Empress
      return (
        <g>
          {/* Star crown (12 stars arc) */}
          <path d="M62 66 Q100 32 138 66" fill="none" stroke="#D2B982" strokeWidth="1" strokeDasharray="2 5" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const angle = Math.PI + (i / 6) * Math.PI;
            const x = 100 + Math.cos(angle) * 34;
            const y = 64 + Math.sin(angle) * 26;
            return <circle key={i} cx={x} cy={y} r="2.2" fill="#E5CFA0" />;
          })}
          {/* Empress enthroned */}
          <circle cx="100" cy="76" r="10" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M68 188 L78 92 L122 92 L134 188 Z" fill="#2D2D48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Scepter */}
          <line x1="126" y1="74" x2="136" y2="152" stroke="#E5CFA0" strokeWidth="1.6" />
          <circle cx="126" cy="72" r="5" fill="#D2B982" fillOpacity="0.25" stroke="#D2B982" strokeWidth="1.3" />
          {/* Venus shield */}
          <path d="M54 150 L82 150 L78 186 Q68 198 58 186 Z" fill="#222438" stroke="#D2B982" strokeWidth="1.3" />
          <circle cx="68" cy="165" r="5.5" fill="none" stroke="#E5CFA0" strokeWidth="1.3" />
          <line x1="68" y1="170.5" x2="68" y2="180" stroke="#E5CFA0" strokeWidth="1.3" />
          <line x1="63" y1="176" x2="73" y2="176" stroke="#E5CFA0" strokeWidth="1.3" />
          {/* Wheat field */}
          <g stroke="#D2B982" strokeWidth="1.1" strokeOpacity="0.7">
            <path d="M36 226 Q42 204 38 190" fill="none" />
            <path d="M48 226 Q54 202 50 188" fill="none" />
            <path d="M150 226 Q144 202 148 188" fill="none" />
            <path d="M162 226 Q156 204 160 190" fill="none" />
          </g>
        </g>
      );

    case 4: // The Emperor
      return (
        <g>
          {/* Mountain peaks */}
          <path d="M24 176 L58 122 L88 164 L132 108 L176 176" fill="none" stroke="#77718D" strokeWidth="1.3" strokeOpacity="0.55" />
          {/* Stone throne */}
          <rect x="52" y="72" width="96" height="132" rx="4" fill="#202235" stroke="#77718D" strokeWidth="1.4" />
          <circle cx="54" cy="84" r="6" fill="none" stroke="#D2B982" strokeWidth="1.2" />
          <circle cx="146" cy="84" r="6" fill="none" stroke="#D2B982" strokeWidth="1.2" />
          {/* Crown & Emperor */}
          <path d="M88 58 L92 48 L100 54 L108 48 L112 58 Z" fill="#D2B982" />
          <circle cx="100" cy="70" r="10" fill="#2B2E48" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M74 172 L82 86 L118 86 L126 172 Z" fill="#303044" stroke="#D2B982" strokeWidth="1.5" />
          {/* Ankh scepter & orb */}
          <line x1="128" y1="88" x2="128" y2="148" stroke="#E5CFA0" strokeWidth="1.7" />
          <circle cx="128" cy="82" r="5" fill="none" stroke="#E5CFA0" strokeWidth="1.5" />
          <line x1="121" y1="92" x2="135" y2="92" stroke="#E5CFA0" strokeWidth="1.5" />
          <circle cx="70" cy="128" r="8" fill="#D2B982" fillOpacity="0.25" stroke="#D2B982" strokeWidth="1.4" />
        </g>
      );

    case 5: // The Hierophant
      return (
        <g>
          {/* Temple pillars */}
          <rect x="34" y="42" width="16" height="176" fill="#222438" stroke="#77718D" strokeWidth="1.2" />
          <rect x="150" y="42" width="16" height="176" fill="#222438" stroke="#77718D" strokeWidth="1.2" />
          {/* Triple crown & figure */}
          <path d="M90 56 L100 36 L110 56 Z" fill="none" stroke="#E5CFA0" strokeWidth="1.4" />
          <line x1="92" y1="49" x2="108" y2="49" stroke="#D2B982" strokeWidth="1.2" />
          <circle cx="100" cy="68" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M78 156 L86 82 L114 82 L122 156 Z" fill="#2D2F48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Triple staff */}
          <line x1="68" y1="54" x2="68" y2="156" stroke="#E5CFA0" strokeWidth="1.5" />
          <line x1="60" y1="64" x2="76" y2="64" stroke="#E5CFA0" strokeWidth="1.3" />
          <line x1="58" y1="73" x2="78" y2="73" stroke="#E5CFA0" strokeWidth="1.3" />
          <line x1="61" y1="82" x2="75" y2="82" stroke="#E5CFA0" strokeWidth="1.3" />
          {/* Crossed keys */}
          <line x1="86" y1="176" x2="114" y2="204" stroke="#D2B982" strokeWidth="1.6" />
          <line x1="114" y1="176" x2="86" y2="204" stroke="#C9C5D0" strokeWidth="1.6" />
          <circle cx="84" cy="206" r="5" fill="none" stroke="#C9C5D0" strokeWidth="1.4" />
          <circle cx="116" cy="206" r="5" fill="none" stroke="#D2B982" strokeWidth="1.4" />
        </g>
      );

    case 6: // The Lovers
      return (
        <g>
          {/* Radiant solar angel above */}
          <circle cx="100" cy="52" r="18" fill="url(#goldGlow)" />
          <path d="M44 62 Q74 44 100 58 Q126 44 156 62" fill="none" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M54 74 Q80 58 100 66 Q120 58 146 74" fill="none" stroke="#D2B982" strokeWidth="1.1" strokeOpacity="0.65" />
          {/* Two trees */}
          <line x1="42" y1="126" x2="42" y2="210" stroke="#77718D" strokeWidth="2" />
          <circle cx="42" cy="116" r="16" fill="#222438" stroke="#D2B982" strokeWidth="1.2" />
          <line x1="158" y1="126" x2="158" y2="210" stroke="#77718D" strokeWidth="2" />
          <circle cx="158" cy="116" r="16" fill="#222438" stroke="#B8A6A0" strokeWidth="1.2" />
          {/* Two figures facing */}
          <circle cx="78" cy="134" r="8" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M68 206 L72 146 L86 146 L90 206 Z" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.3" />
          <circle cx="122" cy="134" r="8" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M110 206 L114 146 L128 146 L132 206 Z" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.3" />
          {/* Central spark between hands */}
          <path d="M88 164 Q100 154 112 164" fill="none" stroke="#E5CFA0" strokeWidth="1.3" />
          <circle cx="100" cy="159" r="3" fill="#E5CFA0" />
        </g>
      );

    case 7: // The Chariot
      return (
        <g>
          {/* Starry canopy */}
          <path d="M48 44 H152 V74 H48 Z" fill="#1D2034" stroke="#D2B982" strokeWidth="1.4" />
          <circle cx="70" cy="58" r="2" fill="#E5CFA0" />
          <circle cx="100" cy="56" r="2.5" fill="#E5CFA0" />
          <circle cx="130" cy="58" r="2" fill="#E5CFA0" />
          {/* Charioteer */}
          <circle cx="100" cy="86" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M82 132 L88 98 L112 98 L118 132 Z" fill="#2D2F48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Chariot body & winged disk */}
          <rect x="64" y="132" width="72" height="44" rx="4" fill="#222438" stroke="#D2B982" strokeWidth="1.5" />
          <circle cx="100" cy="154" r="9" fill="#D2B982" fillOpacity="0.22" stroke="#E5CFA0" strokeWidth="1.3" />
          <path d="M74 154 Q86 146 91 154 M109 154 Q114 146 126 154" fill="none" stroke="#D2B982" strokeWidth="1.2" />
          {/* Two wheels */}
          <circle cx="52" cy="164" r="14" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          <circle cx="148" cy="164" r="14" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          {/* Two contrasting sphinxes */}
          <path d="M40 214 L52 192 L78 192 L82 214 Z" fill="#171923" stroke="#C9C5D0" strokeWidth="1.4" />
          <path d="M118 214 L122 192 L148 192 L160 214 Z" fill="#303044" stroke="#D2B982" strokeWidth="1.4" />
        </g>
      );

    case 8: // Strength
      return (
        <g>
          {/* Infinity above */}
          <path
            d="M100 46 C110 38, 122 42, 120 48 C118 54, 106 54, 100 46 C94 38, 82 42, 84 48 C86 54, 98 54, 100 46 Z"
            fill="none"
            stroke="#E5CFA0"
            strokeWidth="1.5"
          />
          {/* Woman gently cradling lion */}
          <circle cx="88" cy="82" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M64 196 L74 96 L102 96 L108 196 Z" fill="#2B2E48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Lion */}
          <circle cx="122" cy="128" r="18" fill="#222438" stroke="#D2B982" strokeWidth="1.5" />
          <circle cx="122" cy="128" r="11" fill="#303044" stroke="#E5CFA0" strokeWidth="1.2" />
          <path d="M126 144 Q154 150 150 194 L112 194" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          {/* Floral garland */}
          <path d="M84 114 Q106 138 128 144" fill="none" stroke="#B8A6A0" strokeWidth="1.6" strokeDasharray="3 3" />
        </g>
      );

    case 9: // The Hermit
      return (
        <g>
          {/* Mountain summit */}
          <path d="M22 220 L84 166 L124 188 L178 220" fill="#1E2034" stroke="#77718D" strokeWidth="1.4" />
          {/* Cloaked Hermit */}
          <path d="M74 176 L88 74 Q100 62 110 74 L120 176 Z" fill="#26283E" stroke="#D2B982" strokeWidth="1.5" />
          {/* Staff */}
          <line x1="70" y1="90" x2="66" y2="184" stroke="#C9C5D0" strokeWidth="1.8" />
          {/* Lantern with 6-pointed star */}
          <line x1="110" y1="98" x2="138" y2="98" stroke="#D2B982" strokeWidth="1.4" />
          <polygon points="130,104 146,104 150,126 126,126" fill="url(#goldGlow)" stroke="#E5CFA0" strokeWidth="1.4" />
          <polygon points="138,108 143,120 133,120" fill="none" stroke="#171923" strokeWidth="1" />
          <polygon points="138,122 143,110 133,110" fill="none" stroke="#171923" strokeWidth="1" />
          {/* Starlight rays */}
          <circle cx="138" cy="115" r="24" fill="none" stroke="#D2B982" strokeOpacity="0.25" strokeDasharray="2 4" />
        </g>
      );

    case 10: // Wheel of Fortune
      return (
        <g>
          {/* Corner winged emblems */}
          <circle cx="42" cy="46" r="10" fill="none" stroke="#77718D" strokeWidth="1.2" />
          <circle cx="158" cy="46" r="10" fill="none" stroke="#77718D" strokeWidth="1.2" />
          <circle cx="42" cy="204" r="10" fill="none" stroke="#77718D" strokeWidth="1.2" />
          <circle cx="158" cy="204" r="10" fill="none" stroke="#77718D" strokeWidth="1.2" />
          {/* Great Wheel */}
          <circle cx="100" cy="126" r="54" fill="#1E2034" stroke="#D2B982" strokeWidth="2" />
          <circle cx="100" cy="126" r="36" fill="none" stroke="#D2B982" strokeWidth="1.3" />
          <circle cx="100" cy="126" r="14" fill="#D2B982" fillOpacity="0.2" stroke="#E5CFA0" strokeWidth="1.4" />
          {[0, 45, 90, 135].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const dx = Math.cos(rad) * 54;
            const dy = Math.sin(rad) * 54;
            return (
              <line
                key={deg}
                x1={100 - dx}
                y1={126 - dy}
                x2={100 + dx}
                y2={126 + dy}
                stroke="#D2B982"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
            );
          })}
          {/* Sphinx crowning the wheel */}
          <path d="M84 72 L92 56 L112 56 L116 72 Z" fill="#2A2D46" stroke="#E5CFA0" strokeWidth="1.3" />
        </g>
      );

    case 11: // Justice
      return (
        <g>
          {/* Curtain & pillars */}
          <rect x="34" y="42" width="16" height="176" fill="#222438" stroke="#77718D" strokeWidth="1.2" />
          <rect x="150" y="42" width="16" height="176" fill="#222438" stroke="#77718D" strokeWidth="1.2" />
          {/* Justice figure */}
          <rect x="88" y="46" width="24" height="10" fill="#D2B982" fillOpacity="0.3" stroke="#D2B982" strokeWidth="1.3" />
          <circle cx="100" cy="72" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M74 192 L84 86 L116 86 L126 192 Z" fill="#2B2E48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Upright sword in right hand */}
          <line x1="62" y1="42" x2="62" y2="132" stroke="#E5CFA0" strokeWidth="2" />
          <line x1="52" y1="116" x2="72" y2="116" stroke="#D2B982" strokeWidth="1.6" />
          {/* Scales in left hand */}
          <line x1="120" y1="104" x2="152" y2="104" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M120 104 L113 128 H127 Z" fill="none" stroke="#E5CFA0" strokeWidth="1.1" />
          <path d="M152 104 L145 128 H159 Z" fill="none" stroke="#E5CFA0" strokeWidth="1.1" />
        </g>
      );

    case 12: // The Hanged Man
      return (
        <g>
          {/* Living Tau cross */}
          <rect x="34" y="42" width="132" height="10" rx="2" fill="#222438" stroke="#D2B982" strokeWidth="1.4" />
          <line x1="100" y1="52" x2="100" y2="108" stroke="#D2B982" strokeWidth="1.6" />
          {/* Inverted suspended figure */}
          <path d="M100 76 L118 102 L100 120" fill="none" stroke="#D2B982" strokeWidth="1.6" />
          <path d="M84 120 H116 L110 164 H90 Z" fill="#2B2E48" stroke="#D2B982" strokeWidth="1.5" />
          {/* Radiant halo around head */}
          <circle cx="100" cy="178" r="18" fill="url(#goldGlow)" />
          <circle cx="100" cy="178" r="9" fill="#222438" stroke="#E5CFA0" strokeWidth="1.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(rad) * 12}
                y1={178 + Math.sin(rad) * 12}
                x2={100 + Math.cos(rad) * 23}
                y2={178 + Math.sin(rad) * 23}
                stroke="#E5CFA0"
                strokeOpacity="0.7"
                strokeWidth="1"
              />
            );
          })}
        </g>
      );

    case 13: // Death
      return (
        <g>
          {/* Rising sun between twin towers */}
          <path d="M40 162 V116 H56 V162" fill="#202235" stroke="#77718D" strokeWidth="1.3" />
          <path d="M144 162 V116 H160 V162" fill="#202235" stroke="#77718D" strokeWidth="1.3" />
          <path d="M74 162 A26 26 0 0 1 126 162" fill="url(#goldGlow)" stroke="#E5CFA0" strokeWidth="1.4" />
          {/* Horizon */}
          <line x1="22" y1="162" x2="178" y2="162" stroke="#D2B982" strokeWidth="1.2" strokeOpacity="0.6" />
          {/* White mystic rose banner */}
          <line x1="100" y1="54" x2="100" y2="180" stroke="#E5CFA0" strokeWidth="1.6" />
          <path d="M100 58 L156 68 L148 96 L100 92 Z" fill="#171923" stroke="#D2B982" strokeWidth="1.4" />
          {/* 5-petal rose */}
          <circle cx="126" cy="77" r="9" fill="none" stroke="#F5F1F5" strokeWidth="1.2" />
          <circle cx="126" cy="77" r="3.5" fill="#D2B982" />
          {/* Stylized horse silhouette */}
          <path d="M56 204 Q76 164 114 172 L134 204" fill="none" stroke="#C9C5D0" strokeWidth="2" />
        </g>
      );

    case 14: // Temperance
      return (
        <g>
          {/* Winding path toward mountain sun */}
          <path d="M142 64 A12 12 0 1 1 141.9 64" fill="url(#goldGlow)" />
          <path d="M100 220 Q122 178 142 120" fill="none" stroke="#77718D" strokeWidth="1.2" strokeDasharray="3 4" />
          {/* Angel wings */}
          <path d="M36 92 Q70 74 96 98 Q126 74 164 92" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          {/* Angel figure */}
          <circle cx="100" cy="76" r="9" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M78 194 L88 92 L112 92 L122 194 Z" fill="#2B2E48" stroke="#D2B982" strokeWidth="1.5" />
          <polygon points="100,116 108,130 92,130" fill="none" stroke="#E5CFA0" strokeWidth="1.2" />
          {/* Two chalices & flowing alchemical water */}
          <path d="M54 128 H70 L66 142 H58 Z" fill="#D2B982" fillOpacity="0.25" stroke="#D2B982" strokeWidth="1.3" />
          <path d="M130 144 H146 L142 158 H134 Z" fill="#D2B982" fillOpacity="0.25" stroke="#D2B982" strokeWidth="1.3" />
          <path d="M62 136 C84 120, 114 166, 138 150" fill="none" stroke="#AAA5B8" strokeWidth="1.8" />
        </g>
      );

    case 15: // The Devil
      return (
        <g>
          {/* Inverted pentagram */}
          <polygon
            points="100,66 106,48 125,48 110,37 116,19 100,30 84,19 90,37 75,48 94,48"
            transform="translate(0, 14) rotate(180 100 42)"
            fill="none"
            stroke="#B8A6A0"
            strokeWidth="1.2"
          />
          {/* Winged figure on pedestal */}
          <path d="M40 94 L84 106 L84 134 L44 122 Z" fill="#202235" stroke="#77718D" strokeWidth="1.2" />
          <path d="M160 94 L116 106 L116 134 L156 122 Z" fill="#202235" stroke="#77718D" strokeWidth="1.2" />
          <circle cx="100" cy="96" r="10" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M88 84 Q80 72 74 78 M112 84 Q120 72 126 78" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          <rect x="74" y="148" width="52" height="22" fill="#1D1F30" stroke="#D2B982" strokeWidth="1.3" />
          {/* Loose chains */}
          <path d="M100 170 Q76 184 68 202 M100 170 Q124 184 132 202" fill="none" stroke="#D2B982" strokeWidth="1.3" strokeDasharray="4 3" />
          <circle cx="66" cy="206" r="6" fill="none" stroke="#C9C5D0" strokeWidth="1.3" />
          <circle cx="134" cy="206" r="6" fill="none" stroke="#C9C5D0" strokeWidth="1.3" />
        </g>
      );

    case 16: // The Tower
      return (
        <g>
          {/* Tower */}
          <polygon points="74,218 82,80 118,80 126,218" fill="#202235" stroke="#D2B982" strokeWidth="1.5" />
          <rect x="92" y="114" width="16" height="24" rx="8" fill="#171923" stroke="#D2B982" strokeWidth="1.2" />
          <rect x="92" y="158" width="16" height="24" rx="8" fill="#171923" stroke="#D2B982" strokeWidth="1.2" />
          {/* Falling crown */}
          <path d="M116 56 L124 44 L132 54 L140 44 L144 60 Z" fill="#D2B982" transform="rotate(24 130 52)" />
          {/* Lightning bolt */}
          <polyline points="154,28 118,60 130,66 96,98" fill="none" stroke="#E5CFA0" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Sparks */}
          <circle cx="62" cy="116" r="2.5" fill="#D2B982" />
          <circle cx="144" cy="128" r="2.5" fill="#D2B982" />
          <circle cx="52" cy="150" r="2" fill="#B8A6A0" />
          <circle cx="152" cy="164" r="2" fill="#B8A6A0" />
        </g>
      );

    case 17: // The Star
      return (
        <g>
          {/* Central 8-pointed star */}
          <circle cx="100" cy="64" r="26" fill="url(#goldGlow)" />
          <path d="M100 32 L106 58 L132 64 L106 70 L100 96 L94 70 L68 64 L94 58 Z" fill="#E5CFA0" />
          <path d="M80 44 L97 61 L80 84 L99 67 L120 84 L103 61 L120 44 L101 59 Z" fill="#D2B982" fillOpacity="0.65" />
          {/* Seven companion stars */}
          {[
            [44, 48], [62, 36], [140, 36], [156, 48],
            [48, 86], [152, 86], [100, 108],
          ].map(([x, y], idx) => (
            <circle key={idx} cx={x} cy={y} r="2.6" fill="#F5F1F5" fillOpacity="0.9" />
          ))}
          {/* Kneeling figure pouring water */}
          <circle cx="96" cy="140" r="7.5" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.4" />
          <path d="M82 184 L92 150 L108 156 L116 188" fill="none" stroke="#D2B982" strokeWidth="1.5" />
          {/* Pool & streams */}
          <path d="M68 164 Q56 184 56 208" fill="none" stroke="#AAA5B8" strokeWidth="1.5" />
          <path d="M114 166 Q128 186 130 208" fill="none" stroke="#AAA5B8" strokeWidth="1.5" />
          <ellipse cx="100" cy="212" rx="68" ry="12" fill="#1D2034" stroke="#77718D" strokeWidth="1.2" />
          <path d="M56 212 Q100 206 144 212" fill="none" stroke="#D2B982" strokeOpacity="0.6" strokeWidth="1" />
        </g>
      );

    case 18: // The Moon
      return (
        <g>
          {/* Full moon enclosing crescent */}
          <circle cx="100" cy="68" r="28" fill="url(#goldGlow)" stroke="#D2B982" strokeWidth="1.5" />
          <path d="M108 48 A20 20 0 1 0 108 88 A15 15 0 1 1 108 48 Z" fill="#171923" fillOpacity="0.65" />
          {/* Twin towers */}
          <rect x="34" y="114" width="22" height="58" fill="#202235" stroke="#77718D" strokeWidth="1.3" />
          <rect x="144" y="114" width="22" height="58" fill="#202235" stroke="#77718D" strokeWidth="1.3" />
          {/* Winding path from pond */}
          <path d="M100 218 Q84 184 106 156 Q116 136 100 112" fill="none" stroke="#D2B982" strokeWidth="1.6" />
          {/* Pool & crayfish emblem */}
          <ellipse cx="100" cy="216" rx="66" ry="13" fill="#191B2C" stroke="#77718D" strokeWidth="1.3" />
          <circle cx="100" cy="216" r="5" fill="#B8A6A0" />
          {/* Silhouetted wolves */}
          <path d="M56 196 L64 176 L72 196" fill="none" stroke="#C9C5D0" strokeWidth="1.4" />
          <path d="M128 196 L136 176 L144 196" fill="none" stroke="#C9C5D0" strokeWidth="1.4" />
        </g>
      );

    case 19: // The Sun
      return (
        <g>
          {/* Radiant Sun */}
          <circle cx="100" cy="84" r="36" fill="url(#goldGlow)" />
          <circle cx="100" cy="84" r="22" fill="#D2B982" fillOpacity="0.3" stroke="#E5CFA0" strokeWidth="1.8" />
          {Array.from({ length: 16 }, (_, i) => {
            const angle = (i * Math.PI) / 8;
            const inner = 26;
            const outer = i % 2 === 0 ? 48 : 38;
            return (
              <line
                key={i}
                x1={100 + Math.cos(angle) * inner}
                y1={84 + Math.sin(angle) * inner}
                x2={100 + Math.cos(angle) * outer}
                y2={84 + Math.sin(angle) * outer}
                stroke="#E5CFA0"
                strokeWidth={i % 2 === 0 ? 1.6 : 1.1}
              />
            );
          })}
          {/* Sunflowers & garden wall */}
          <rect x="28" y="164" width="144" height="24" fill="#202235" stroke="#77718D" strokeWidth="1.3" />
          {[54, 100, 146].map((x) => (
            <g key={x}>
              <line x1={x} y1="158" x2={x} y2="196" stroke="#D2B982" strokeWidth="1.4" />
              <circle cx={x} cy="152" r="9" fill="#D2B982" fillOpacity="0.28" stroke="#E5CFA0" strokeWidth="1.3" />
              <circle cx={x} cy="152" r="3.5" fill="#171923" />
            </g>
          ))}
        </g>
      );

    case 20: // Judgement
      return (
        <g>
          {/* Radiant trumpet from clouds */}
          <path d="M56 54 Q100 34 144 54" fill="none" stroke="#77718D" strokeWidth="1.4" />
          <polygon points="94,48 106,48 114,88 86,88" fill="#D2B982" fillOpacity="0.28" stroke="#E5CFA0" strokeWidth="1.5" />
          {/* Sound waves */}
          <path d="M74 102 Q100 116 126 102" fill="none" stroke="#D2B982" strokeWidth="1.3" />
          <path d="M62 118 Q100 136 138 118" fill="none" stroke="#D2B982" strokeOpacity="0.6" strokeWidth="1.2" />
          {/* Rising figures */}
          {[62, 100, 138].map((x) => (
            <g key={x}>
              <circle cx={x} cy="154" r="6.5" fill="#2A2D46" stroke="#D2B982" strokeWidth="1.3" />
              <path d={`M${x - 10} 194 L${x} 164 L${x + 10} 194`} fill="none" stroke="#D2B982" strokeWidth="1.4" />
            </g>
          ))}
          <rect x="44" y="196" width="112" height="18" fill="#1D1F30" stroke="#77718D" strokeWidth="1.2" />
        </g>
      );

    case 21: // The World
    default:
      return (
        <g>
          {/* Four corner symbols */}
          <circle cx="42" cy="48" r="8" fill="none" stroke="#D2B982" strokeOpacity="0.65" strokeWidth="1.2" />
          <circle cx="158" cy="48" r="8" fill="none" stroke="#D2B982" strokeOpacity="0.65" strokeWidth="1.2" />
          <circle cx="42" cy="202" r="8" fill="none" stroke="#D2B982" strokeOpacity="0.65" strokeWidth="1.2" />
          <circle cx="158" cy="202" r="8" fill="none" stroke="#D2B982" strokeOpacity="0.65" strokeWidth="1.2" />
          {/* Great Laurel Wreath */}
          <ellipse cx="100" cy="126" rx="46" ry="64" fill="none" stroke="#D2B982" strokeWidth="2.2" />
          <ellipse cx="100" cy="126" rx="39" ry="57" fill="none" stroke="#E5CFA0" strokeWidth="1" strokeDasharray="4 4" />
          {/* Dancing figure inside wreath */}
          <circle cx="100" cy="96" r="8" fill="#2A2D46" stroke="#E5CFA0" strokeWidth="1.4" />
          <path d="M84 128 Q100 106 116 128 L104 162 L90 150 Z" fill="#2D2F48" stroke="#D2B982" strokeWidth="1.4" />
          {/* Two wands */}
          <line x1="72" y1="104" x2="88" y2="122" stroke="#E5CFA0" strokeWidth="1.5" />
          <line x1="128" y1="104" x2="112" y2="122" stroke="#E5CFA0" strokeWidth="1.5" />
        </g>
      );
  }
};
