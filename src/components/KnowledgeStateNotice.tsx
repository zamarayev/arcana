import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { Locale } from '../domain/types';
import { UI_COPY } from '../i18n/translations';

interface KnowledgeNoticeProps {
  locale: Locale;
  compact?: boolean;
  className?: string;
}

export const KnowledgeLoadingNotice: React.FC<KnowledgeNoticeProps> = ({
  locale,
  compact = false,
  className = '',
}) => {
  const t = UI_COPY[locale].common;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 rounded-xl border border-[#77718D]/25 bg-[#222438]/75 text-[#C9C5D0] ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'justify-center px-5 py-8 text-sm'
      } ${className}`}
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#D2B982]" />
      <span>{t.loadingKnowledge}</span>
    </div>
  );
};

interface KnowledgeErrorNoticeProps extends KnowledgeNoticeProps {
  onRetry?: () => void;
}

export const KnowledgeErrorNotice: React.FC<KnowledgeErrorNoticeProps> = ({
  locale,
  onRetry,
  compact = false,
  className = '',
}) => {
  const t = UI_COPY[locale].common;

  return (
    <div
      role="alert"
      className={`rounded-xl border border-[#B8A6A0]/40 bg-[#222438]/90 ${
        compact ? 'space-y-2.5 p-3.5 text-xs' : 'space-y-4 p-6 text-sm'
      } ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B8A6A0]" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold text-[#F5F1F5]">{t.knowledgeErrorTitle}</p>
          <p className="leading-relaxed text-[#C9C5D0]">{t.knowledgeErrorBody}</p>
        </div>
      </div>
      {onRetry && (
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[#D2B982] px-4 py-2 text-xs font-semibold text-[#171923] transition-opacity hover:opacity-90 sm:min-h-[38px] sm:py-1.5"
          >
            {t.retry}
          </button>
        </div>
      )}
    </div>
  );
};
