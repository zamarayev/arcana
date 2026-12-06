import React from 'react';
import type { TarotCard } from '../domain/types';

export type CardMotionTheme =
  | 'solar'
  | 'lunar'
  | 'fire-lightning'
  | 'bloom-wind'
  | 'arcane-veil'
  | 'wands'
  | 'cups'
  | 'swords'
  | 'pentacles';

export function getCardMotionTheme(card: TarotCard): CardMotionTheme {
  if (card.arcanaType === 'major') {
    switch (card.id) {
      case 'major-1':
      case 'major-10':
      case 'major-19':
      case 'major-20':
      case 'major-21':
        return 'solar';
      case 'major-2':
      case 'major-9':
      case 'major-17':
      case 'major-18':
        return 'lunar';
      case 'major-7':
      case 'major-8':
      case 'major-15':
      case 'major-16':
        return 'fire-lightning';
      case 'major-0':
      case 'major-3':
      case 'major-6':
      case 'major-14':
        return 'bloom-wind';
      default:
        return 'arcane-veil';
    }
  }
  return card.suit ?? 'wands';
}

interface TarotCardMotionOverlayProps {
  card: TarotCard;
  rich: boolean;
}

export const TarotCardMotionOverlay: React.FC<TarotCardMotionOverlayProps> = ({ card, rich }) => {
  const theme = getCardMotionTheme(card);
  const sweepDelay = `${((card.sortOrder % 7) * 0.75).toFixed(2)}s`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle diagonal antique gold foil shimmer across every card */}
      <div
        style={{ animationDelay: sweepDelay }}
        className="animate-foil-sweep absolute inset-y-0 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-[#FFF2C6]/55 to-transparent mix-blend-screen"
      />

      {/* Lightweight elemental aura for compact grids (sm/fluid) */}
      {!rich && (
        <div
          style={{ animationDelay: sweepDelay }}
          className={`animate-back-pulse absolute inset-0 ${
            theme === 'cups' || theme === 'lunar'
              ? 'bg-[radial-gradient(circle_at_50%_28%,rgba(167,216,245,0.22),transparent_68%)]'
              : theme === 'swords'
                ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(220,235,255,0.22),transparent_68%)]'
                : theme === 'wands' || theme === 'fire-lightning'
                  ? 'bg-[radial-gradient(circle_at_50%_75%,rgba(255,176,84,0.22),transparent_68%)]'
                  : 'bg-[radial-gradient(circle_at_50%_25%,rgba(248,220,120,0.22),transparent_68%)]'
          }`}
        />
      )}

      {/* Rich living effects for focused cards (md/lg) */}
      {rich && (theme === 'solar' || theme === 'arcane-veil') && (
        <>
          <div className="absolute -top-1/4 left-1/2 h-[120%] w-[120%] -translate-x-1/2 opacity-40 mix-blend-screen">
            <svg viewBox="0 0 200 200" className="animate-rays-spin h-full w-full">
              <defs>
                <radialGradient id={`rayGrad-${card.id}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFEFA8" stopOpacity="0.85" />
                  <stop offset="65%" stopColor="#E6BA5A" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#E6BA5A" stopOpacity="0" />
                </radialGradient>
              </defs>
              {Array.from({ length: 12 }, (_, idx) => (
                <polygon
                  key={idx}
                  points="100,100 92,4 108,4"
                  fill={`url(#rayGrad-${card.id})`}
                  transform={`rotate(${idx * 30} 100 100)`}
                />
              ))}
            </svg>
          </div>
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-star-twinkle absolute top-[18%] left-[22%] h-1.5 w-1.5 rounded-full bg-[#FFF4C8] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.4s' }}
            className="animate-star-twinkle absolute top-[26%] right-[18%] h-1 w-1 rounded-full bg-[#FFF4C8] shadow-[0_0_6px_#FFE082]"
          />
          <span
            style={{ animationDelay: '0.8s' }}
            className="animate-ember-rise absolute bottom-[16%] left-[32%] h-1 w-1 rounded-full bg-[#F7D77E]"
          />
        </>
      )}

      {rich && theme === 'lunar' && (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#B4D2F0]/25 via-[#D9E8FA]/10 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.1s' }}
            className="animate-star-twinkle absolute top-[14%] left-[20%] h-1.5 w-1.5 rounded-full bg-[#F5F7FF] shadow-[0_0_8px_#CFE5FF]"
          />
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle absolute top-[22%] right-[22%] h-2 w-2 rounded-full bg-[#FFF5D0] shadow-[0_0_10px_#FFE699]"
          />
          <span
            style={{ animationDelay: '2.1s' }}
            className="animate-star-twinkle absolute top-[38%] left-[72%] h-1 w-1 rounded-full bg-[#E8F2FF] shadow-[0_0_6px_#CFE5FF]"
          />
          <span
            style={{ animationDelay: '0.6s' }}
            className="animate-star-twinkle absolute top-[32%] left-[14%] h-1 w-1 rounded-full bg-[#FFF5D0] shadow-[0_0_6px_#FFE699]"
          />
        </>
      )}

      {rich && (theme === 'wands' || theme === 'fire-lightning') && (
        <>
          {card.id === 'major-16' && (
            <div className="animate-lightning-flash absolute inset-0 bg-gradient-to-b from-[#FFF8D8]/60 via-[#B6D8FF]/20 to-transparent mix-blend-screen" />
          )}
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#FF9B42]/28 via-[#FFCA6B]/10 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-ember-rise absolute bottom-[12%] left-[18%] h-1.5 w-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_8px_#FF9B3D]"
          />
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-ember-rise absolute bottom-[8%] left-[48%] h-1 w-1 rounded-full bg-[#FFE8A3] shadow-[0_0_6px_#FFAC47]"
          />
          <span
            style={{ animationDelay: '2.2s' }}
            className="animate-ember-rise absolute bottom-[14%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#FFB85C] shadow-[0_0_8px_#FF8426]"
          />
          <span
            style={{ animationDelay: '2.9s' }}
            className="animate-ember-rise absolute bottom-[18%] left-[34%] h-1 w-1 rounded-full bg-[#FFE28A] shadow-[0_0_6px_#FFA53D]"
          />
        </>
      )}

      {rich && (theme === 'cups' || theme === 'bloom-wind') && (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#88C9EB]/26 via-[#D9F1FC]/10 to-transparent mix-blend-screen" />
          <div
            style={{ animationDelay: '1.8s' }}
            className="animate-mist-drift absolute inset-x-0 top-[20%] h-1/3 bg-gradient-to-r from-transparent via-[#FFF4D6]/18 to-transparent mix-blend-screen"
          />
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[16%] left-[24%] h-1.5 w-1.5 rounded-full bg-[#D9F4FF] shadow-[0_0_8px_#9BE0FF]"
          />
          <span
            style={{ animationDelay: '1.6s' }}
            className="animate-star-twinkle absolute top-[24%] right-[24%] h-1.5 w-1.5 rounded-full bg-[#FFF7D6] shadow-[0_0_8px_#FFE89E]"
          />
          <span
            style={{ animationDelay: '2.4s' }}
            className="animate-ember-rise absolute bottom-[22%] right-[28%] h-1 w-1 rounded-full bg-[#FFEBB8] shadow-[0_0_6px_#FFD67A]"
          />
        </>
      )}

      {rich && theme === 'swords' && (
        <>
          <div
            style={{ animationDelay: '0.3s' }}
            className="animate-wind-streak absolute top-[22%] left-0 h-0.5 w-2/3 bg-gradient-to-r from-transparent via-[#E6F2FF]/65 to-transparent"
          />
          <div
            style={{ animationDelay: '2.4s' }}
            className="animate-wind-streak absolute top-[48%] left-0 h-0.5 w-1/2 bg-gradient-to-r from-transparent via-[#D5E9FF]/55 to-transparent"
          />
          <span
            style={{ animationDelay: '1.2s' }}
            className="animate-star-twinkle absolute top-[18%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#F4F9FF] shadow-[0_0_8px_#BFDFFF]"
          />
        </>
      )}

      {rich && theme === 'pentacles' && (
        <>
          <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(236,196,104,0.22),transparent_72%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.3s' }}
            className="animate-star-twinkle absolute top-[22%] left-[26%] h-1.5 w-1.5 rounded-full bg-[#FFEAA3] shadow-[0_0_8px_#E7BC52]"
          />
          <span
            style={{ animationDelay: '1.5s' }}
            className="animate-star-twinkle absolute bottom-[26%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#FFEAA3] shadow-[0_0_8px_#E7BC52]"
          />
          <span
            style={{ animationDelay: '0.9s' }}
            className="animate-ember-rise absolute bottom-[14%] left-[44%] h-1 w-1 rounded-full bg-[#F9DB7E] shadow-[0_0_6px_#D9A841]"
          />
        </>
      )}
    </div>
  );
};
