import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { ALL_CARDS } from '../data/cards';
import type { ArcanaType, Locale, TarotCard, TarotSuit } from '../domain/types';
import { UI_COPY } from '../i18n/translations';
import { TarotCardArt } from '../components/TarotCardArt';

interface EncyclopediaViewProps {
  locale: Locale;
  onBack: () => void;
}

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({ locale, onBack }) => {
  const t = UI_COPY[locale];

  const [search, setSearch] = useState('');
  const [arcanaFilter, setArcanaFilter] = useState<'all' | ArcanaType>('all');
  const [suitFilter, setSuitFilter] = useState<'all' | TarotSuit>('all');
  const [selectedCard, setSelectedCard] = useState<TarotCard | null>(null);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_CARDS.filter((card) => {
      if (arcanaFilter !== 'all' && card.arcanaType !== arcanaFilter) return false;
      if (suitFilter !== 'all' && card.suit !== suitFilter) return false;
      if (!q) return true;
      return (
        card.name[locale].toLowerCase().includes(q) ||
        card.keywords[locale].some((k) => k.toLowerCase().includes(q)) ||
        card.shortSummary[locale].toLowerCase().includes(q)
      );
    });
  }, [search, arcanaFilter, suitFilter, locale]);

  if (selectedCard) {
    return (
      <div key={selectedCard.id} className="animate-view-up mx-auto max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setSelectedCard(null)}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.encyclopedia.title}</span>
        </button>

        <div className="space-y-6 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6 sm:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <TarotCardArt card={selectedCard} locale={locale} size="lg" className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-3">
              <p className="text-xs text-[#D2B982]">
                {selectedCard.arcanaType === 'major'
                  ? `${t.encyclopedia.majorArcana} · ${selectedCard.romanNumeral}`
                  : `${t.encyclopedia.minorArcana} · ${
                      selectedCard.suit ? t.encyclopedia.suits[selectedCard.suit] : ''
                    }`}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#F5F1F5]">
                {selectedCard.name[locale]}
              </h1>
              <p className="text-sm leading-relaxed text-[#C9C5D0]">
                {selectedCard.shortSummary[locale]}
              </p>
              <div className="pt-1 text-xs text-[#C9C5D0]">
                <span className="font-semibold text-[#F5F1F5]">{t.encyclopedia.keywords}: </span>
                {selectedCard.keywords[locale].join(' · ')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#77718D]/20 pt-5 sm:grid-cols-2">
            <div className="rounded-xl border border-[#77718D]/20 bg-[#303044]/60 p-4">
              <h2 className="font-display text-xl font-semibold text-[#D2B982]">
                {t.common.upright}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F5F1F5]">
                {selectedCard.uprightMeaning[locale]}
              </p>
            </div>
            <div className="rounded-xl border border-[#77718D]/20 bg-[#303044]/60 p-4">
              <h2 className="font-display text-xl font-semibold text-[#B8A6A0]">
                {t.common.reversed}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F5F1F5]">
                {selectedCard.reversedMeaning[locale]}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.encyclopedia.symbolism}
            </h2>
            <p className="text-sm leading-relaxed text-[#C9C5D0]">
              {selectedCard.symbolism[locale]}
            </p>
          </div>

          <div className="space-y-3 border-t border-[#77718D]/20 pt-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.encyclopedia.contextsTitle}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextLove}</p>
                <p className="mt-1 text-sm text-[#F5F1F5]">{selectedCard.contexts.love[locale]}</p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextCareer}</p>
                <p className="mt-1 text-sm text-[#F5F1F5]">{selectedCard.contexts.career[locale]}</p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextFinance}</p>
                <p className="mt-1 text-sm text-[#F5F1F5]">{selectedCard.contexts.finance[locale]}</p>
              </div>
              <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/60 p-3.5">
                <p className="text-xs font-semibold text-[#D2B982]">{t.encyclopedia.contextSelf}</p>
                <p className="mt-1 text-sm text-[#F5F1F5]">{selectedCard.contexts.self[locale]}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-[#77718D]/20 pt-4 text-xs text-[#AAA5B8]">
            <p className="font-semibold text-[#C9C5D0]">{t.encyclopedia.sourceTitle}</p>
            <p className="mt-1">{selectedCard.sourceAttribution}</p>
            <p className="mt-0.5">{selectedCard.license}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key="catalog" className="animate-view-up space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#C9C5D0] hover:text-[#F5F1F5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
          {t.encyclopedia.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#C9C5D0]">{t.encyclopedia.subtitle}</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.encyclopedia.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#77718D] focus:border-[#D2B982] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'major', 'minor'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setArcanaFilter(type);
                if (type === 'major') setSuitFilter('all');
              }}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                arcanaFilter === type
                  ? 'bg-[#D2B982] text-[#171923]'
                  : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              {type === 'all'
                ? t.encyclopedia.allCards
                : type === 'major'
                  ? t.encyclopedia.majorArcana
                  : t.encyclopedia.minorArcana}
            </button>
          ))}
        </div>

        {arcanaFilter !== 'major' && (
          <div className="flex flex-wrap gap-2 border-t border-[#77718D]/20 pt-3">
            {(['all', 'wands', 'cups', 'swords', 'pentacles'] as const).map((suit) => (
              <button
                key={suit}
                type="button"
                onClick={() => {
                  setSuitFilter(suit);
                  if (suit !== 'all') setArcanaFilter('minor');
                }}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                  suitFilter === suit
                    ? 'border border-[#D2B982] bg-[#303044] text-[#D2B982]'
                    : 'bg-[#171923]/70 text-[#C9C5D0] hover:text-[#F5F1F5]'
                }`}
              >
                {t.encyclopedia.suits[suit]}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-8 text-center text-sm text-[#C9C5D0]">
          {t.common.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedCard(card)}
              className="group flex flex-col items-center rounded-2xl border border-[#77718D]/20 bg-[#222438] p-2.5 text-center transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
            >
              <TarotCardArt card={card} locale={locale} size="fluid" />
              <span className="mt-2.5 line-clamp-1 text-xs font-medium text-[#C9C5D0] group-hover:text-[#F5F1F5]">
                {card.keywords[locale].slice(0, 2).join(' · ')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
