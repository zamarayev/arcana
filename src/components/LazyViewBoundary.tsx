import React, { Component, Suspense, createContext, lazy, useContext } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import type { Locale } from '../domain/types';
import { UI_COPY } from '../i18n/translations';

export const LazyRetryContext = createContext<number>(0);

export interface LazyLoadAttemptContext {
  attempt: number;
  generation: number;
}

export interface LazyWithRetryOptions {
  maxAutoRetries?: number;
  retryDelayMs?: number;
  lazyImpl?: typeof lazy;
}

export function appendRetryQueryParam(url: string, retryAttempt: number): string {
  if (retryAttempt <= 0) return url;
  const hashIndex = url.indexOf('#');
  const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : '';
  const queryIndex = base.indexOf('?');

  if (queryIndex < 0) {
    return `${base}?retry=${retryAttempt}${hash}`;
  }

  const pathname = base.slice(0, queryIndex);
  const searchParams = new URLSearchParams(base.slice(queryIndex + 1));
  searchParams.set('retry', String(retryAttempt));
  return `${pathname}?${searchParams.toString()}${hash}`;
}

export async function loadWithAutoRetry<T>(
  loader: (context: LazyLoadAttemptContext) => Promise<T>,
  options?: {
    maxAutoRetries?: number;
    retryDelayMs?: number;
    generation?: number;
  }
): Promise<T> {
  const maxAutoRetries = Math.max(0, options?.maxAutoRetries ?? 2);
  const retryDelayMs = Math.max(0, options?.retryDelayMs ?? 20);
  const generation = options?.generation ?? 0;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxAutoRetries; attempt += 1) {
    try {
      return await loader({ attempt, generation });
    } catch (error) {
      lastError = error;
      if (attempt < maxAutoRetries && retryDelayMs > 0) {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, retryDelayMs);
        });
      }
    }
  }
  throw lastError;
}

export function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: (context: LazyLoadAttemptContext) => Promise<{ default: T }>,
  options?: LazyWithRetryOptions
): React.FC<React.ComponentProps<T>> {
  const maxAutoRetries = options?.maxAutoRetries ?? 2;
  const retryDelayMs = options?.retryDelayMs ?? 20;
  const createLazy = options?.lazyImpl ?? lazy;

  const lazyByGeneration = new Map<number, ReturnType<typeof lazy>>();
  const getLazy = (generation: number) => {
    let c = lazyByGeneration.get(generation);
    if (!c) {
      c = createLazy(() =>
        loadWithAutoRetry(loader, {
          maxAutoRetries,
          retryDelayMs,
          generation,
        })
      );
      lazyByGeneration.set(generation, c);
    }
    return c;
  };

  const RetryableLazyComponent: React.FC<React.ComponentProps<T>> = (props) => {
    const generation = useContext(LazyRetryContext);
    const LazyComponent = getLazy(generation);
    return <LazyComponent {...props} />;
  };

  return RetryableLazyComponent;
}

export function reloadCurrentPage(): void {
  if (typeof window !== 'undefined' && window.location?.reload) {
    window.location.reload();
  }
}

export const LazyViewErrorFallback: React.FC<{
  locale: Locale;
  onRetry: () => void;
  onReload?: () => void;
}> = ({ locale, onRetry, onReload = reloadCurrentPage }) => {
  const t = UI_COPY[locale] ?? UI_COPY.ru;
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
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-5 py-2.5 text-sm font-semibold text-[#171923] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#F5F1F5]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{t.common.retry}</span>
        </button>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/45 bg-[#303044] px-5 py-2.5 text-sm font-semibold text-[#F5F1F5] transition-colors hover:border-[#D2B982]/60 focus-visible:outline-2 focus-visible:outline-[#D2B982]"
        >
          <RotateCcw className="h-4 w-4 text-[#D2B982]" aria-hidden="true" />
          <span>{t.common.reloadPage}</span>
        </button>
      </div>
    </div>
  );
};

interface LazyViewErrorBoundaryProps {
  locale: Locale;
  resetKey: string;
  onReload?: () => void;
  children: React.ReactNode;
}

interface LazyViewErrorBoundaryState {
  hasError: boolean;
  retryToken: number;
}

export class LazyViewErrorBoundary extends Component<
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

  handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      retryToken: prev.retryToken + 1,
    }));
  };

  handleReload = () => {
    if (this.props.onReload) {
      this.props.onReload();
    } else {
      reloadCurrentPage();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <LazyViewErrorFallback
          locale={this.props.locale}
          onRetry={this.handleRetry}
          onReload={this.handleReload}
        />
      );
    }

    return (
      <LazyRetryContext.Provider value={this.state.retryToken}>
        <React.Fragment key={`${this.props.resetKey}:${this.state.retryToken}`}>
          {this.props.children}
        </React.Fragment>
      </LazyRetryContext.Provider>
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
  onReload?: () => void;
  children: React.ReactNode;
}

export const LazyViewBoundary: React.FC<LazyViewBoundaryProps> = ({
  locale,
  resetKey,
  onReload,
  children,
}) => (
  <LazyViewErrorBoundary locale={locale} resetKey={resetKey} onReload={onReload}>
    <Suspense fallback={<LazyViewFallback locale={locale} />}>{children}</Suspense>
  </LazyViewErrorBoundary>
);
