import React, { Component, Suspense } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Locale } from '../domain/types';
import { UI_COPY } from '../i18n/translations';

interface LazyViewErrorBoundaryProps {
  locale: Locale;
  resetKey: string;
  children: React.ReactNode;
}

interface LazyViewErrorBoundaryState {
  hasError: boolean;
  retryToken: number;
}

class LazyViewErrorBoundary extends Component<
  LazyViewErrorBoundaryProps,
  LazyViewErrorBoundaryState
> {
  state: LazyViewErrorBoundaryState = {
    hasError: false,
    retryToken: 0,
  };

  static getDerivedStateFromError(): Partial<LazyViewErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: LazyViewErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  private handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      retryToken: prev.retryToken + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      const t = UI_COPY[this.props.locale] ?? UI_COPY.ru;
      return (
        <div
          role="alert"
          className="mx-auto flex min-h-[260px] max-w-lg flex-col items-center justify-center rounded-2xl border border-[#77718D]/30 bg-[#222438]/90 px-6 py-8 text-center"
        >
          <h2 className="font-display text-2xl font-semibold text-[#F5F1F5]">
            {t.common.chunkLoadErrorTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">
            {t.common.chunkLoadErrorBody}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#F5F1F5]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t.common.retry}</span>
          </button>
        </div>
      );
    }

    return (
      <React.Fragment key={`${this.props.resetKey}:${this.state.retryToken}`}>
        {this.props.children}
      </React.Fragment>
    );
  }
}

export const LazyViewFallback: React.FC<{ locale: Locale }> = ({ locale }) => {
  const t = UI_COPY[locale] ?? UI_COPY.ru;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#77718D]/20 bg-[#222438]/60 px-6 py-10 text-center"
    >
      <span
        aria-hidden="true"
        className="h-7 w-7 animate-spin rounded-full border-2 border-[#D2B982]/30 border-t-[#D2B982]"
      />
      <p className="text-sm font-medium text-[#C9C5D0]">{t.common.loadingScreen}</p>
    </div>
  );
};

interface LazyViewBoundaryProps {
  locale: Locale;
  resetKey: string;
  children: React.ReactNode;
}

export const LazyViewBoundary: React.FC<LazyViewBoundaryProps> = ({
  locale,
  resetKey,
  children,
}) => (
  <LazyViewErrorBoundary locale={locale} resetKey={resetKey}>
    <Suspense fallback={<LazyViewFallback locale={locale} />}>{children}</Suspense>
  </LazyViewErrorBoundary>
);
