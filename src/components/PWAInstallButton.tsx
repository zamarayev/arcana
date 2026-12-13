import React, { useState } from 'react';
import { Download } from 'lucide-react';
import type { Locale } from '../domain/types';
import { UI_COPY } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

interface PWAInstallButtonProps {
  locale: Locale;
  compact?: boolean;
  variant?: 'button' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  locale,
  compact = false,
  variant = 'button',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = UI_COPY[locale] ?? UI_COPY.ru;

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const triggerButton = isInstallable ? (
    <button
      type="button"
      onClick={() => void install()}
      className={
        compact
          ? 'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D2B982]/50 bg-[#222438] px-2.5 text-xs font-semibold text-[#D2B982] transition-colors hover:border-[#D2B982] focus-visible:outline-2 focus-visible:outline-[#D2B982] md:min-h-[40px]'
          : 'inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-4 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#F5F1F5]'
      }
    >
      <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{compact ? t.pwa.installShort : t.pwa.installApp}</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => setShowIOSGuide(true)}
      className={
        compact
          ? 'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#77718D]/40 bg-[#222438] px-2.5 text-xs font-semibold text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982] md:min-h-[40px]'
          : 'inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/40 bg-[#303044] px-4 py-2.5 text-sm font-semibold text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982]'
      }
    >
      <Download className="h-4 w-4 shrink-0 text-[#D2B982]" aria-hidden="true" />
      <span>{compact ? t.pwa.installShort : t.pwa.installIos}</span>
    </button>
  );

  return (
    <>
      {variant === 'card' ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D2B982]/30 bg-[#222438] p-6">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
              {t.pwa.installTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{t.pwa.installDesc}</p>
          </div>
          {triggerButton}
        </section>
      ) : (
        triggerButton
      )}

      {isIOS && (
        <Modal open={showIOSGuide} title={t.pwa.iosTitle} onClose={() => setShowIOSGuide(false)}>
          <div className="space-y-3 text-sm leading-relaxed text-[#C9C5D0]">
            <p>{t.pwa.iosStep1}</p>
            <p>{t.pwa.iosStep2}</p>
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="min-h-[44px] rounded-xl bg-[#D2B982] px-5 py-2 text-sm font-semibold text-[#171923]"
            >
              {t.common.close}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
};
