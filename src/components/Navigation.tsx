import React from 'react';
import { BookOpen, Clock, Compass, Home, ShoppingBag, User, Volume2, VolumeX } from 'lucide-react';
import type { Locale } from '../domain/types';
import { UI_COPY } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

export type MainTab = 'home' | 'spreads' | 'shop' | 'history' | 'profile';

interface NavigationProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onOpenDaily: () => void;
  locale: Locale;
  onToggleLocale: () => void;
  isSoundOn: boolean;
  onToggleSound: () => void;
  isOnline: boolean;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  onOpenDaily,
  locale,
  onToggleLocale,
  isSoundOn,
  onToggleSound,
  isOnline,
}) => {
  const t = UI_COPY[locale];

  const tabs: { id: MainTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, Icon: Home },
    { id: 'spreads', label: t.nav.spreads, Icon: Compass },
    { id: 'shop', label: t.nav.shop, Icon: ShoppingBag },
    { id: 'history', label: t.nav.history, Icon: Clock },
    { id: 'profile', label: t.nav.profile, Icon: User },
  ];

  return (
    <>
      {/* Desktop Top Bar — 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-[#77718D]/20 bg-[#171923]/98 [transform:translate3d(0,0,0)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 md:h-16 md:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-wider text-[#F5F1F5] transition-colors hover:text-[#D2B982] focus-visible:outline-2 focus-visible:outline-[#D2B982] md:text-2xl"
          >
            {t.brand}
          </button>

          {/* Zone 2: Desktop 5 Nav Links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {tabs.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#D2B982] ${
                    active
                      ? 'border-[#D2B982] text-[#D2B982]'
                      : 'border-transparent text-[#C9C5D0] hover:text-[#F5F1F5]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA on desktop, Sound toggle & Language switch */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              data-sound-toggle="true"
              onClick={onToggleSound}
              aria-pressed={isSoundOn}
              aria-label={isSoundOn ? t.common.soundOn : t.common.soundOff}
              title={isSoundOn ? t.common.soundOn : t.common.soundOff}
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#D2B982] md:min-h-[40px] md:min-w-[40px] ${
                isSoundOn
                  ? 'border-[#D2B982]/70 bg-[#D2B982]/15 text-[#D2B982]'
                  : 'border-[#77718D]/35 bg-[#222438] text-[#C9C5D0] hover:border-[#D2B982]/60 hover:text-[#F5F1F5]'
              }`}
            >
              {isSoundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <PWAInstallButton locale={locale} compact />
            <button
              type="button"
              onClick={onOpenDaily}
              className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#D2B982] px-4 py-2 text-xs font-semibold text-[#171923] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#F5F1F5] md:inline-flex"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t.home.dailyCta}</span>
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-[#77718D]/35 bg-[#222438] px-2.5 text-xs font-semibold text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982] md:hidden"
              aria-label="Switch language"
            >
              {locale.toUpperCase()}
            </button>
          </div>
        </div>

        {/* Honest offline banner only when actually offline */}
        {!isOnline && (
          <div className="border-t border-[#D2B982]/25 bg-[#222438] px-4 py-1.5 text-center text-xs text-[#D2B982]">
            {t.common.offlineNotice}
          </div>
        )}
      </header>

      {/* Mobile Fixed Bottom Navigation — Exact 5 tabs */}
      <nav
        className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-[#77718D]/25 bg-[#171923] [transform:translate3d(0,0,0)] md:hidden"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#D2B982] ${
                  active ? 'text-[#D2B982]' : 'text-[#C9C5D0] hover:text-[#F5F1F5]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="max-w-full truncate px-0.5 text-[11px] leading-tight font-medium tracking-tight">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-0.5 w-4 rounded-full transition-opacity ${
                    active ? 'bg-[#D2B982] opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
