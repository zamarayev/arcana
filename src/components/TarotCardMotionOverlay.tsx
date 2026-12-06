import React from 'react';
import type { TarotCard, TarotSuit } from '../domain/types';
import { MajorArcanaMotion } from './MajorArcanaMotion';

interface TarotCardMotionOverlayProps {
  card: TarotCard;
  rich: boolean;
}

type MinorRankGroup = 'ace' | 'pip-early' | 'pip-late' | 'page' | 'knight' | 'queen' | 'king';

function getMinorRankGroup(num: number): MinorRankGroup {
  if (num === 1) return 'ace';
  if (num <= 6) return 'pip-early';
  if (num <= 10) return 'pip-late';
  if (num === 11) return 'page';
  if (num === 12) return 'knight';
  if (num === 13) return 'queen';
  return 'king';
}

const MinorArcanaMotion: React.FC<{ suit: TarotSuit; number: number; cardId: string; rich: boolean }> = ({
  suit,
  number,
  cardId,
  rich,
}) => {
  const rank = getMinorRankGroup(number);
  const phase = `${((number % 5) * 0.45).toFixed(2)}s`;

  if (!rich) {
    return (
      <>
        <div
          style={{ animationDelay: phase }}
          className={`animate-back-pulse absolute inset-0 mix-blend-screen ${
            suit === 'wands'
              ? 'bg-[radial-gradient(circle_at_50%_75%,rgba(255,168,76,0.28),transparent_68%)]'
              : suit === 'cups'
                ? 'bg-[radial-gradient(circle_at_50%_40%,rgba(148,214,250,0.28),transparent_68%)]'
                : suit === 'swords'
                  ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(214,234,255,0.28),transparent_68%)]'
                  : 'bg-[radial-gradient(circle_at_50%_45%,rgba(244,210,114,0.28),transparent_68%)]'
          }`}
        />
        {(rank === 'ace' || rank === 'queen' || rank === 'king') && (
          <span
            style={{ animationDelay: phase }}
            className={`animate-star-twinkle absolute top-[18%] right-[20%] h-1.5 w-1.5 rounded-full ${
              suit === 'cups'
                ? 'bg-[#DFF5FF] shadow-[0_0_6px_#8AD8FF]'
                : suit === 'swords'
                  ? 'bg-[#F2F8FF] shadow-[0_0_6px_#B8D9FF]'
                  : 'bg-[#FFF2BA] shadow-[0_0_6px_#FFD666]'
            }`}
          />
        )}
      </>
    );
  }

  return (
    <>
      {/* Aces: divine cloud-hand radiance */}
      {rank === 'ace' && (
        <div className="absolute top-[12%] left-1/2 h-32 w-32 -translate-x-1/2 opacity-45 mix-blend-screen">
          <svg viewBox="0 0 120 120" className="animate-rays-spin h-full w-full">
            <defs>
              <radialGradient id={`aceRay-${cardId}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF6C4" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#F2C864" stopOpacity="0" />
              </radialGradient>
            </defs>
            {Array.from({ length: 10 }, (_, idx) => (
              <polygon
                key={idx}
                points="60,60 55,6 65,6"
                fill={`url(#aceRay-${cardId})`}
                transform={`rotate(${idx * 36} 60 60)`}
              />
            ))}
          </svg>
        </div>
      )}

      {/* Sovereign & Court accents */}
      {(rank === 'queen' || rank === 'king') && (
        <div className="animate-beam-pulse absolute inset-y-0 left-[28%] w-[44%] bg-gradient-to-b from-[#FFEAA3]/24 via-transparent to-transparent mix-blend-screen" />
      )}
      {rank === 'knight' && (
        <div
          style={{ animationDelay: phase }}
          className="animate-wind-streak absolute top-[42%] left-0 h-0.5 w-3/4 bg-gradient-to-r from-transparent via-[#FFF0BE]/70 to-transparent"
        />
      )}

      {/* Elemental Suit Signatures */}
      {suit === 'wands' && (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#FF9B42]/28 via-[#FFCA6B]/10 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-ember-rise absolute bottom-[12%] left-[22%] h-1.5 w-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_8px_#FF9B3D]"
          />
          <span
            style={{ animationDelay: '1.3s' }}
            className="animate-ember-rise absolute bottom-[10%] left-[50%] h-1 w-1 rounded-full bg-[#FFE8A3] shadow-[0_0_6px_#FFAC47]"
          />
          <span
            style={{ animationDelay: '2.3s' }}
            className="animate-ember-rise absolute bottom-[16%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#FFB85C] shadow-[0_0_8px_#FF8426]"
          />
          {rank === 'pip-late' && (
            <span
              style={{ animationDelay: '0.8s' }}
              className="animate-ember-rise absolute bottom-[22%] left-[36%] h-1 w-1 rounded-full bg-[#FFE28A]"
            />
          )}
        </>
      )}

      {suit === 'cups' && (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#88C9EB]/28 via-[#D9F1FC]/10 to-transparent mix-blend-screen" />
          <div
            style={{ animationDelay: phase }}
            className="animate-ripple absolute bottom-[16%] left-1/2 h-14 w-20 -translate-x-1/2 rounded-full border border-[#BFEAFF]/45"
          />
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[18%] left-[26%] h-1.5 w-1.5 rounded-full bg-[#D9F4FF] shadow-[0_0_8px_#9BE0FF]"
          />
          <span
            style={{ animationDelay: '1.7s' }}
            className="animate-star-twinkle absolute top-[24%] right-[24%] h-1.5 w-1.5 rounded-full bg-[#FFF7D6] shadow-[0_0_8px_#FFE89E]"
          />
        </>
      )}

      {suit === 'swords' && (
        <>
          <div
            style={{ animationDelay: '0.3s' }}
            className="animate-wind-streak absolute top-[24%] left-0 h-0.5 w-2/3 bg-gradient-to-r from-transparent via-[#E6F2FF]/70 to-transparent"
          />
          <div
            style={{ animationDelay: '2.1s' }}
            className="animate-wind-streak absolute top-[54%] left-0 h-0.5 w-1/2 bg-gradient-to-r from-transparent via-[#D5E9FF]/60 to-transparent"
          />
          {rank === 'pip-late' && (
            <div className="animate-mist-drift absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-[#7E99B8]/25 to-transparent mix-blend-screen" />
          )}
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle absolute top-[20%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#F4F9FF] shadow-[0_0_8px_#BFDFFF]"
          />
        </>
      )}

      {suit === 'pentacles' && (
        <>
          <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(236,196,104,0.24),transparent_72%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.3s' }}
            className="animate-star-twinkle absolute top-[22%] left-[24%] h-1.5 w-1.5 rounded-full bg-[#FFEAA3] shadow-[0_0_8px_#E7BC52]"
          />
          <span
            style={{ animationDelay: '1.5s' }}
            className="animate-star-twinkle absolute bottom-[24%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#FFEAA3] shadow-[0_0_8px_#E7BC52]"
          />
          <span
            style={{ animationDelay: '0.9s' }}
            className="animate-ember-rise absolute bottom-[16%] left-[44%] h-1.5 w-1.5 rounded-full bg-[#F9DB7E] shadow-[0_0_6px_#D9A841]"
          />
        </>
      )}
    </>
  );
};

export const TarotCardMotionOverlay: React.FC<TarotCardMotionOverlayProps> = ({ card, rich }) => {
  const sweepDelay = `${((card.sortOrder % 7) * 0.65).toFixed(2)}s`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle diagonal antique gold foil shimmer across every card */}
      <div
        style={{ animationDelay: sweepDelay }}
        className="animate-foil-sweep absolute inset-y-0 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-[#FFF2C6]/55 to-transparent mix-blend-screen"
      />

      {card.arcanaType === 'major' ? (
        <MajorArcanaMotion cardId={card.id} rich={rich} />
      ) : (
        <MinorArcanaMotion
          suit={card.suit ?? 'wands'}
          number={card.number}
          cardId={card.id}
          rich={rich}
        />
      )}
    </div>
  );
};
