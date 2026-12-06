import React, { useMemo } from 'react';
import { Flame, Layers, Sparkles } from 'lucide-react';
import { synthesizeReading } from '../domain/synthesis';
import type { DrawnCardRecord, Locale, ReadingSynthesis } from '../domain/types';
import { UI_COPY } from '../i18n/translations';

interface ReadingSynthesisPanelProps {
  cards: DrawnCardRecord[];
  synthesis?: ReadingSynthesis;
  locale: Locale;
}

export const ReadingSynthesisPanel: React.FC<ReadingSynthesisPanelProps> = ({
  cards,
  synthesis,
  locale,
}) => {
  const t = UI_COPY[locale];

  const data = useMemo(() => {
    if (synthesis) return synthesis;
    return synthesizeReading(cards);
  }, [synthesis, cards]);

  if (!data || cards.length < 2) {
    return null;
  }

  const getSynergyBadge = (synergy: 'high' | 'tension' | 'moderate') => {
    if (synergy === 'high') {
      return {
        label: t.spreads.synergyHigh,
        className: 'border-[#D2B982]/50 bg-[#D2B982]/15 text-[#D2B982]',
      };
    }
    if (synergy === 'tension') {
      return {
        label: t.spreads.synergyTension,
        className: 'border-[#B8A6A0]/50 bg-[#B8A6A0]/15 text-[#B8A6A0]',
      };
    }
    return {
      label: t.spreads.synergyModerate,
      className: 'border-[#77718D]/45 bg-[#303044] text-[#C9C5D0]',
    };
  };

  return (
    <section className="space-y-5 rounded-2xl border border-[#D2B982]/30 bg-[#171923]/80 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D2B982]/35 bg-[#D2B982]/10 text-[#D2B982]">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
            {t.spreads.synthesisTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#C9C5D0]">{t.spreads.synthesisSubtitle}</p>
        </div>
      </div>

      {/* Overall Summary */}
      <div className="rounded-xl border border-[#D2B982]/25 bg-[#222438]/90 p-4">
        <p className="text-xs font-semibold text-[#D2B982]">{t.spreads.synthesisSummaryTitle}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-[#F5F1F5]">{data.summary[locale]}</p>
      </div>

      {/* Key Combinations */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
          {t.spreads.keyCombinationsTitle}
        </h3>
        {data.keyCombinations.length > 0 ? (
          <div className="space-y-2.5">
            {data.keyCombinations.map((combo) => (
              <div
                key={`${combo.cards[0]}-${combo.cards[1]}-${combo.positionOrders.join('-')}`}
                className="rounded-xl border border-[#D2B982]/30 bg-[#303044]/65 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-lg font-semibold text-[#F5F1F5]">
                    {combo.theme[locale]}
                  </p>
                  <span className="text-xs text-[#D2B982] tabular-nums">
                    {combo.positionOrders[0]}. {combo.cardNames[0][locale]} +{' '}
                    {combo.positionOrders[1]}. {combo.cardNames[1][locale]}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#C9C5D0]">
                  {combo.meaning[locale]}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-[#77718D]/20 bg-[#222438]/60 p-3.5 text-xs leading-relaxed text-[#C9C5D0]">
            {t.spreads.noKeyCombinations}
          </p>
        )}
      </div>

      {/* Arcana balance & Elements */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#77718D]/25 bg-[#222438]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D2B982]">
            <Layers className="h-3.5 w-3.5" />
            <span>{t.spreads.arcanaLevelTitle}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#C9C5D0] tabular-nums">
            <span>
              {t.spreads.arcanaMajorCount}:{' '}
              <strong className="text-[#F5F1F5]">{data.arcanaRule.majorCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.spreads.arcanaMinorCount}:{' '}
              <strong className="text-[#F5F1F5]">{data.arcanaRule.minorCount}</strong>
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#F5F1F5]">
            {data.arcanaRule.text[locale]}
          </p>
        </div>

        <div className="rounded-xl border border-[#77718D]/25 bg-[#222438]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D2B982]">
            <Flame className="h-3.5 w-3.5" />
            <span>{t.spreads.elementsTitle}</span>
          </div>
          {data.dominantElement && (
            <p className="mt-2 text-xs text-[#C9C5D0] tabular-nums">
              {t.spreads.dominantElementLabel}:{' '}
              <strong className="text-[#F5F1F5]">
                {data.dominantElement.label[locale]} ({data.dominantElement.count})
              </strong>
            </p>
          )}
          {data.elementInteractions.length > 0 && (
            <div className="mt-2.5 space-y-2.5">
              {data.elementInteractions.map((el) => {
                const badge = getSynergyBadge(el.synergy);
                return (
                  <div
                    key={`${el.elements[0]}-${el.elements[1]}`}
                    className="rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5F1F5]">
                        {el.elementsLocalized[0][locale]} + {el.elementsLocalized[1][locale]}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                      {el.text[locale]}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Orientation dynamics */}
      {data.orientationInteractions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-[#D2B982] uppercase">
            {t.spreads.orientationsTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {data.orientationInteractions.map((ori) => (
              <div
                key={`${ori.pair}-${ori.positionOrders.join('-')}`}
                className="rounded-xl border border-[#77718D]/20 bg-[#222438]/65 p-3.5"
              >
                <p className="text-[11px] font-medium text-[#D2B982] tabular-nums">
                  {ori.positionOrders[0]} → {ori.positionOrders[1]}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{ori.text[locale]}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
