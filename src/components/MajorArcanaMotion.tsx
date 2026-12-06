import React from 'react';

interface MajorArcanaMotionProps {
  cardId: string;
  rich: boolean;
}

export const MajorArcanaMotion: React.FC<MajorArcanaMotionProps> = ({ cardId, rich }) => {
  if (!rich) {
    switch (cardId) {
      case 'major-0':
      case 'major-3':
      case 'major-19':
      case 'major-21':
        return (
          <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_75%_22%,rgba(255,228,128,0.34),transparent_65%)] mix-blend-screen" />
        );
      case 'major-2':
      case 'major-9':
      case 'major-17':
      case 'major-18':
        return (
          <>
            <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(190,224,255,0.3),transparent_65%)] mix-blend-screen" />
            <span className="animate-star-twinkle absolute top-[18%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#F5F8FF] shadow-[0_0_6px_#CFE4FF]" />
          </>
        );
      case 'major-15':
      case 'major-16':
        return (
          <>
            <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_50%_80%,rgba(255,130,66,0.3),transparent_65%)] mix-blend-screen" />
            {cardId === 'major-16' && (
              <div className="animate-lightning-flash absolute inset-0 bg-gradient-to-b from-[#FFF7D6]/50 to-transparent mix-blend-screen" />
            )}
          </>
        );
      case 'major-10':
      case 'major-11':
      case 'major-14':
      case 'major-20':
        return (
          <div className="animate-beam-pulse absolute inset-y-0 left-1/4 w-1/2 bg-gradient-to-b from-[#FFEAA3]/25 via-[#F4D078]/14 to-transparent mix-blend-screen" />
        );
      default:
        return (
          <div className="animate-back-pulse absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(232,198,122,0.28),transparent_68%)] mix-blend-screen" />
        );
    }
  }

  switch (cardId) {
    case 'major-0': // The Fool — cliff breeze, sunlit corner, floating white-gold feathers/pollen
      return (
        <>
          <div className="animate-back-pulse absolute -top-6 -right-6 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(255,236,155,0.55),transparent_70%)] mix-blend-screen" />
          <div className="animate-wind-streak absolute top-[26%] left-0 h-0.5 w-2/3 bg-gradient-to-r from-transparent via-[#FFF7D6]/70 to-transparent" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-petal-float absolute top-[18%] left-[24%] h-1.5 w-2 rounded-full bg-[#FFFDF0]/90 shadow-[0_0_6px_#FFF0B8]"
          />
          <span
            style={{ animationDelay: '1.7s' }}
            className="animate-petal-float absolute top-[34%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#FFEFA8]/85 shadow-[0_0_6px_#FFE082]"
          />
          <span
            style={{ animationDelay: '2.9s' }}
            className="animate-ember-rise absolute bottom-[22%] right-[24%] h-1 w-1 rounded-full bg-[#FFF7D6]"
          />
        </>
      );

    case 'major-1': // The Magician — glowing infinity lemniscate halo + ascending golden spark
      return (
        <>
          <div className="animate-beam-pulse absolute inset-y-0 left-[28%] w-[44%] bg-gradient-to-b from-[#FFE99C]/35 via-transparent to-[#F2C363]/20 mix-blend-screen" />
          <svg
            viewBox="0 0 100 32"
            className="animate-back-pulse absolute top-[10%] left-1/2 h-8 w-20 -translate-x-1/2 mix-blend-screen"
          >
            <path
              d="M28,16 C28,8 42,8 50,16 C58,24 72,24 72,16 C72,8 58,8 50,16 C42,24 28,24 28,16 Z"
              fill="none"
              stroke="#FFE89E"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[22%] left-[26%] h-1.5 w-1.5 rounded-full bg-[#FFF0B3] shadow-[0_0_8px_#FFD66B]"
          />
          <span
            style={{ animationDelay: '1.5s' }}
            className="animate-star-twinkle absolute top-[20%] right-[24%] h-1.5 w-1.5 rounded-full bg-[#FFF5CC] shadow-[0_0_8px_#FFE082]"
          />
        </>
      );

    case 'major-2': // The High Priestess — veil mist & moonlit crescent shimmer
      return (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#9CC8EB]/30 via-[#DCEEFF]/10 to-transparent mix-blend-screen" />
          <div className="animate-back-pulse absolute top-[14%] left-1/2 h-20 w-20 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(202,228,255,0.42),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.3s' }}
            className="animate-star-twinkle absolute top-[18%] left-[48%] h-1.5 w-1.5 rounded-full bg-[#F5F9FF] shadow-[0_0_8px_#CFE5FF]"
          />
          <span
            style={{ animationDelay: '1.8s' }}
            className="animate-star-twinkle absolute top-[28%] right-[22%] h-1 w-1 rounded-full bg-[#DCEEFF]"
          />
        </>
      );

    case 'major-3': // The Empress — harvest warmth, golden crown stars & floating blossom petals
      return (
        <>
          <div className="animate-back-pulse absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#E8B858]/28 via-[#FFE499]/10 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-star-twinkle absolute top-[14%] left-[34%] h-1.5 w-1.5 rounded-full bg-[#FFF4C2] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle absolute top-[12%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#FFF4C2] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '0.5s' }}
            className="animate-petal-float absolute top-[28%] left-[22%] h-1.5 w-2 rounded-full bg-[#FFE2C6]/85 shadow-[0_0_6px_#FFD1A3]"
          />
          <span
            style={{ animationDelay: '2.1s' }}
            className="animate-petal-float absolute top-[24%] right-[24%] h-1.5 w-2 rounded-full bg-[#FFF1C2]/85 shadow-[0_0_6px_#FFE082]"
          />
        </>
      );

    case 'major-4': // The Emperor — regal amber sun-throne aura & steady embers
      return (
        <>
          <div className="animate-beam-pulse absolute inset-y-0 left-[22%] w-[56%] bg-gradient-to-t from-[#E27B38]/30 via-[#F2B857]/16 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[16%] left-[24%] h-1.5 w-1.5 rounded-full bg-[#FFC670] shadow-[0_0_8px_#FF9233]"
          />
          <span
            style={{ animationDelay: '1.9s' }}
            className="animate-ember-rise absolute bottom-[14%] right-[24%] h-1.5 w-1.5 rounded-full bg-[#FFD78A] shadow-[0_0_8px_#FFA142]"
          />
        </>
      );

    case 'major-5': // The Hierophant — descending sanctuary light shafts & rising incense wisps
      return (
        <>
          <div className="animate-beam-pulse absolute top-0 left-[18%] h-full w-[22%] bg-gradient-to-b from-[#FFF0B8]/32 via-[#E6C06A]/10 to-transparent mix-blend-screen" />
          <div
            style={{ animationDelay: '1.5s' }}
            className="animate-beam-pulse absolute top-0 right-[18%] h-full w-[22%] bg-gradient-to-b from-[#FFF0B8]/32 via-[#E6C06A]/10 to-transparent mix-blend-screen"
          />
          <span
            style={{ animationDelay: '0.6s' }}
            className="animate-ember-rise absolute bottom-[18%] left-[48%] h-1.5 w-1.5 rounded-full bg-[#FFF2C6] shadow-[0_0_8px_#E7C572]"
          />
        </>
      );

    case 'major-6': // The Lovers — radiant Archangel solar wings glow & rising twin sparks
      return (
        <>
          <div className="animate-back-pulse absolute -top-4 left-1/2 h-32 w-36 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,222,120,0.52),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-ember-rise absolute bottom-[20%] left-[28%] h-1.5 w-1.5 rounded-full bg-[#FFD4B8] shadow-[0_0_8px_#FFA07A]"
          />
          <span
            style={{ animationDelay: '1.2s' }}
            className="animate-ember-rise absolute bottom-[20%] right-[28%] h-1.5 w-1.5 rounded-full bg-[#FFEAA8] shadow-[0_0_8px_#FFD66B]"
          />
        </>
      );

    case 'major-7': // The Chariot — starry canopy & twin dynamic motion streaks
      return (
        <>
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-star-twinkle absolute top-[12%] left-[22%] h-1.5 w-1.5 rounded-full bg-[#EFF5FF] shadow-[0_0_8px_#BFDFFF]"
          />
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle absolute top-[14%] left-[50%] h-1.5 w-1.5 rounded-full bg-[#FFF5CC] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.9s' }}
            className="animate-star-twinkle absolute top-[12%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#EFF5FF] shadow-[0_0_8px_#BFDFFF]"
          />
          <div
            style={{ animationDelay: '0.4s' }}
            className="animate-wind-streak absolute top-[44%] left-0 h-0.5 w-3/4 bg-gradient-to-r from-transparent via-[#FFE9A3]/75 to-transparent"
          />
          <div
            style={{ animationDelay: '2.2s' }}
            className="animate-wind-streak absolute top-[62%] left-0 h-0.5 w-2/3 bg-gradient-to-r from-transparent via-[#DCEEFF]/65 to-transparent"
          />
        </>
      );

    case 'major-8': // Strength — warm golden lion-heart radiance & infinity glow
      return (
        <>
          <div className="animate-back-pulse absolute top-[24%] left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,204,102,0.45),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.5s' }}
            className="animate-star-twinkle absolute top-[16%] left-[42%] h-1.5 w-1.5 rounded-full bg-[#FFF4C2] shadow-[0_0_8px_#FFD66B]"
          />
          <span
            style={{ animationDelay: '1.4s' }}
            className="animate-ember-rise absolute bottom-[24%] left-[34%] h-1.5 w-1.5 rounded-full bg-[#FFE399] shadow-[0_0_8px_#FFB84D]"
          />
        </>
      );

    case 'major-9': // The Hermit — pulsing 6-pointed lantern starlight & snowy mountain mist
      return (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#AFC9E6]/28 via-transparent to-transparent mix-blend-screen" />
          <div className="animate-back-pulse absolute top-[26%] right-[16%] h-20 w-20 rounded-full bg-[radial-gradient(circle,rgba(255,232,140,0.65),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-star-twinkle absolute top-[34%] right-[25%] h-2 w-2 rounded-full bg-[#FFF7D6] shadow-[0_0_12px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.6s' }}
            className="animate-petal-float absolute top-[20%] left-[24%] h-1 w-1 rounded-full bg-[#E8F3FF]/85"
          />
        </>
      );

    case 'major-10': // Wheel of Fortune — counter-rotating celestial rings & cloud gold gleams
      return (
        <>
          <div className="absolute top-1/2 left-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 opacity-45 mix-blend-screen">
            <svg viewBox="0 0 120 120" className="animate-rays-spin h-full w-full">
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke="#FFE699"
                strokeWidth="1.4"
                strokeDasharray="6 6"
              />
            </svg>
          </div>
          <div className="absolute top-1/2 left-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 opacity-40 mix-blend-screen">
            <svg viewBox="0 0 120 120" className="animate-counter-spin h-full w-full">
              <circle
                cx="60"
                cy="60"
                r="36"
                fill="none"
                stroke="#F4C764"
                strokeWidth="1.2"
                strokeDasharray="3 5"
              />
            </svg>
          </div>
          <span
            style={{ animationDelay: '0.3s' }}
            className="animate-star-twinkle absolute top-[14%] left-[16%] h-1.5 w-1.5 rounded-full bg-[#FFF2C2]"
          />
          <span
            style={{ animationDelay: '1.3s' }}
            className="animate-star-twinkle absolute bottom-[16%] right-[16%] h-1.5 w-1.5 rounded-full bg-[#FFF2C2]"
          />
        </>
      );

    case 'major-11': // Justice — vertical sword blade gleam & twin golden scale glimmers
      return (
        <>
          <div className="animate-beam-pulse absolute inset-y-0 left-[46%] w-[8%] bg-gradient-to-b from-[#F0F7FF]/55 via-[#DCEBFF]/20 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-star-twinkle absolute top-[46%] left-[22%] h-1.5 w-1.5 rounded-full bg-[#FFE79E] shadow-[0_0_8px_#F2C96B]"
          />
          <span
            style={{ animationDelay: '1.8s' }}
            className="animate-star-twinkle absolute top-[46%] right-[22%] h-1.5 w-1.5 rounded-full bg-[#FFE79E] shadow-[0_0_8px_#F2C96B]"
          />
        </>
      );

    case 'major-12': // The Hanged Man — serene lower halo radiance & ascending quiet motes
      return (
        <>
          <div className="animate-back-pulse absolute bottom-[16%] left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,228,138,0.52),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[22%] left-[44%] h-1.5 w-1.5 rounded-full bg-[#FFF2C2] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.7s' }}
            className="animate-star-twinkle absolute top-[26%] left-[32%] h-1 w-1 rounded-full bg-[#DCEEFF]"
          />
        </>
      );

    case 'major-13': // Death — rising dawn-horizon glow behind & drifting twilight particles
      return (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-[16%] h-1/3 bg-gradient-to-t from-[#F4C46D]/30 via-[#C9C2D8]/12 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-petal-float absolute top-[24%] left-[24%] h-1 w-1.5 rounded-full bg-[#E5DFEE]/80"
          />
          <span
            style={{ animationDelay: '1.9s' }}
            className="animate-petal-float absolute top-[32%] right-[26%] h-1 w-1.5 rounded-full bg-[#FFE4A3]/80"
          />
        </>
      );

    case 'major-14': // Temperance — diagonal flowing water shimmer between chalices & sunlit path
      return (
        <>
          <div
            style={{ animationDelay: '0.2s' }}
            className="animate-wind-streak absolute top-[44%] left-0 h-1 w-3/4 bg-gradient-to-r from-transparent via-[#AEE6FF]/70 to-transparent"
          />
          <div className="animate-back-pulse absolute top-[18%] right-[16%] h-20 w-20 rounded-full bg-[radial-gradient(circle,rgba(255,224,130,0.44),transparent_70%)] mix-blend-screen" />
          <span
            style={{ animationDelay: '0.9s' }}
            className="animate-ember-rise absolute bottom-[22%] left-[36%] h-1.5 w-1.5 rounded-full bg-[#D1F2FF] shadow-[0_0_8px_#8ED8FF]"
          />
        </>
      );

    case 'major-15': // The Devil — underworld crimson-amber embers rising & shadow pulse
      return (
        <>
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#E85B2E]/32 via-[#FF9940]/10 to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="animate-ember-rise absolute bottom-[10%] left-[20%] h-1.5 w-1.5 rounded-full bg-[#FF8B47] shadow-[0_0_8px_#FF5722]"
          />
          <span
            style={{ animationDelay: '1.2s' }}
            className="animate-ember-rise absolute bottom-[14%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#FFC266] shadow-[0_0_8px_#FF8A33]"
          />
          <span
            style={{ animationDelay: '2.1s' }}
            className="animate-ember-rise absolute bottom-[12%] right-[20%] h-1.5 w-1.5 rounded-full bg-[#FF7A45] shadow-[0_0_8px_#FF4B26]"
          />
        </>
      );

    case 'major-16': // The Tower — lightning flash, crown sparks falling & rising storm smoke
      return (
        <>
          <div className="animate-lightning-flash absolute inset-0 bg-gradient-to-br from-[#FFF8D8]/65 via-[#9ECBFF]/25 to-transparent mix-blend-screen" />
          <svg
            viewBox="0 0 100 100"
            className="animate-lightning-flash absolute top-0 right-0 h-2/3 w-2/3 mix-blend-screen"
          >
            <polyline
              points="92,4 62,28 74,32 42,58"
              fill="none"
              stroke="#FFF6C4"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            style={{ animationDelay: '0.3s' }}
            className="animate-crown-sparks absolute top-[22%] left-[44%] h-1.5 w-1.5 rounded-full bg-[#FFCC66] shadow-[0_0_8px_#FF8833]"
          />
          <span
            style={{ animationDelay: '1.1s' }}
            className="animate-crown-sparks absolute top-[28%] left-[56%] h-1 w-1 rounded-full bg-[#FFE28A] shadow-[0_0_6px_#FFA53D]"
          />
          <span
            style={{ animationDelay: '1.8s' }}
            className="animate-ember-rise absolute bottom-[14%] left-[26%] h-1.5 w-1.5 rounded-full bg-[#FFB457] shadow-[0_0_8px_#FF7A2E]"
          />
        </>
      );

    case 'major-17': // The Star — central 8-pointed star pulse, 7 twinkling stars & water shimmer
      return (
        <>
          <div className="animate-back-pulse absolute top-[14%] left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,244,184,0.52),transparent_70%)] mix-blend-screen" />
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#8DD1F5]/30 via-transparent to-transparent mix-blend-screen" />
          <span
            style={{ animationDelay: '0.1s' }}
            className="animate-star-twinkle absolute top-[20%] left-[48%] h-2 w-2 rounded-full bg-[#FFF9DB] shadow-[0_0_12px_#FFE89E]"
          />
          <span
            style={{ animationDelay: '0.8s' }}
            className="animate-star-twinkle absolute top-[14%] left-[20%] h-1.5 w-1.5 rounded-full bg-[#F5FAFF] shadow-[0_0_8px_#BFE6FF]"
          />
          <span
            style={{ animationDelay: '1.5s' }}
            className="animate-star-twinkle absolute top-[16%] right-[18%] h-1.5 w-1.5 rounded-full bg-[#F5FAFF] shadow-[0_0_8px_#BFE6FF]"
          />
          <span
            style={{ animationDelay: '2.2s' }}
            className="animate-star-twinkle absolute top-[30%] left-[14%] h-1 w-1 rounded-full bg-[#FFF4C8]"
          />
          <span
            style={{ animationDelay: '2.7s' }}
            className="animate-star-twinkle absolute top-[28%] right-[16%] h-1 w-1 rounded-full bg-[#FFF4C8]"
          />
        </>
      );

    case 'major-18': // The Moon — glowing lunar halo, twilight mist & pond ripples
      return (
        <>
          <div className="animate-back-pulse absolute top-[8%] left-1/2 h-28 w-28 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,234,158,0.48),transparent_70%)] mix-blend-screen" />
          <div className="animate-mist-drift absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#75A3D1]/28 via-[#C4DDF7]/10 to-transparent mix-blend-screen" />
          <div
            style={{ animationDelay: '0.3s' }}
            className="animate-ripple absolute bottom-[12%] left-1/2 h-14 w-24 -translate-x-1/2 rounded-full border border-[#CBE7FF]/45"
          />
        </>
      );

    case 'major-19': // The Sun — 16-ray spinning golden sun & rising sunlit pollen motes
      return (
        <>
          <div className="absolute -top-1/4 left-1/2 h-[115%] w-[115%] -translate-x-1/2 opacity-50 mix-blend-screen">
            <svg viewBox="0 0 200 200" className="animate-rays-spin h-full w-full">
              <defs>
                <radialGradient id="sunRayMajor19" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFF5B8" stopOpacity="0.92" />
                  <stop offset="65%" stopColor="#F2BE4E" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#F2BE4E" stopOpacity="0" />
                </radialGradient>
              </defs>
              {Array.from({ length: 16 }, (_, idx) => (
                <polygon
                  key={idx}
                  points="100,100 94,4 106,4"
                  fill="url(#sunRayMajor19)"
                  transform={`rotate(${idx * 22.5} 100 100)`}
                />
              ))}
            </svg>
          </div>
          <span
            style={{ animationDelay: '0.4s' }}
            className="animate-ember-rise absolute bottom-[22%] left-[30%] h-1.5 w-1.5 rounded-full bg-[#FFF2B2] shadow-[0_0_8px_#FFD659]"
          />
          <span
            style={{ animationDelay: '1.6s' }}
            className="animate-ember-rise absolute bottom-[18%] right-[28%] h-1.5 w-1.5 rounded-full bg-[#FFF2B2] shadow-[0_0_8px_#FFD659]"
          />
        </>
      );

    case 'major-20': // Judgement — ascending trumpet sound rings & awakening golden beams
      return (
        <>
          <div className="animate-beam-pulse absolute inset-y-0 left-[25%] w-1/2 bg-gradient-to-b from-[#FFEAA3]/38 via-[#F4D078]/14 to-transparent mix-blend-screen" />
          <div
            style={{ animationDelay: '0.2s' }}
            className="animate-ripple absolute top-[22%] left-1/2 h-24 w-24 -translate-x-1/2 rounded-full border border-[#FFEAA3]/55"
          />
          <div
            style={{ animationDelay: '2.1s' }}
            className="animate-ripple absolute top-[22%] left-1/2 h-24 w-24 -translate-x-1/2 rounded-full border border-[#FFEAA3]/45"
          />
          <span
            style={{ animationDelay: '0.7s' }}
            className="animate-ember-rise absolute bottom-[14%] left-[48%] h-1.5 w-1.5 rounded-full bg-[#FFF4C4]"
          />
        </>
      );

    case 'major-21': // The World — rotating laurel-wreath shimmer ring & 4 cosmic corner stars
    default:
      return (
        <>
          <div className="absolute top-1/2 left-1/2 h-40 w-28 -translate-x-1/2 -translate-y-1/2 opacity-45 mix-blend-screen">
            <svg viewBox="0 0 100 140" className="animate-back-pulse h-full w-full">
              <ellipse
                cx="50"
                cy="70"
                rx="38"
                ry="54"
                fill="none"
                stroke="#FFE89E"
                strokeWidth="1.6"
                strokeDasharray="5 4"
              />
            </svg>
          </div>
          <span
            style={{ animationDelay: '0.1s' }}
            className="animate-star-twinkle absolute top-[12%] left-[14%] h-1.5 w-1.5 rounded-full bg-[#FFF4C8] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '0.9s' }}
            className="animate-star-twinkle absolute top-[12%] right-[14%] h-1.5 w-1.5 rounded-full bg-[#FFF4C8] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '1.7s' }}
            className="animate-star-twinkle absolute bottom-[12%] left-[14%] h-1.5 w-1.5 rounded-full bg-[#FFF4C8] shadow-[0_0_8px_#FFE082]"
          />
          <span
            style={{ animationDelay: '2.5s' }}
            className="animate-star-twinkle absolute bottom-[12%] right-[14%] h-1.5 w-1.5 rounded-full bg-[#FFF4C8] shadow-[0_0_8px_#FFE082]"
          />
        </>
      );
  }
};
