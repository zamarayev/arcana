import React, { lazy } from 'react';
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import appSource from '../App.tsx?raw';
import {
  LazyRetryContext,
  LazyViewBoundary,
  LazyViewErrorBoundary,
  LazyViewErrorFallback,
  LazyViewFallback,
  appendRetryQueryParam,
  lazyWithRetry,
  loadWithAutoRetry,
} from '../components/LazyViewBoundary';
import { UI_COPY } from '../i18n/translations';

describe('Secondary screen code splitting & LazyViewBoundary', () => {
  it('keeps HomeView eagerly imported while lazyWithRetry-loading all 7 secondary views in App.tsx', () => {
    expect(appSource).toMatch(/import\s+\{\s*HomeView\s*\}\s+from\s+['"]\.\/views\/HomeView['"]/);

    const lazyViews = [
      'SpreadsView',
      'DailyView',
      'SolarView',
      'EncyclopediaView',
      'ShopView',
      'HistoryView',
      'ProfileView',
    ];

    for (const viewName of lazyViews) {
      expect(appSource).not.toMatch(
        new RegExp(`^import\\s+\\{?\\s*${viewName}[\\s\\S]{0,40}from\\s+['"]\\.\\/views\\/${viewName}['"]`, 'm')
      );
      expect(appSource).toMatch(
        new RegExp(
          `const\\s+${viewName}\\s*=\\s*lazyWithRetry\\([\\s\\S]*?import\\(['"]\\.\\/views\\/${viewName}['"]\\)`
        )
      );
    }

    expect(appSource).toContain('<LazyViewBoundary');
  });

  it('renders localized Suspense fallback and Retry/Reload strings cleanly in RU, UK, and EN', () => {
    for (const locale of ['ru', 'uk', 'en'] as const) {
      const html = renderToStaticMarkup(React.createElement(LazyViewFallback, { locale }));
      expect(html).toContain('role="status"');
      expect(html).toContain(UI_COPY[locale].common.loadingScreen);

      const errHtml = renderToStaticMarkup(
        React.createElement(LazyViewErrorFallback, {
          locale,
          onRetry: () => undefined,
          onReload: () => undefined,
        })
      );
      expect(errHtml).toContain('role="alert"');
      expect(errHtml).toContain(UI_COPY[locale].common.chunkLoadErrorTitle);
      expect(errHtml).toContain(UI_COPY[locale].common.chunkLoadErrorBody);
      expect(errHtml).toContain(UI_COPY[locale].common.retry);
      expect(errHtml).toContain(UI_COPY[locale].common.reloadPage);
    }
  });

  it('renders LazyViewBoundary Suspense fallback when child component suspends', () => {
    const NeverResolved = lazy(() => new Promise<{ default: React.ComponentType }>(() => {}));
    const html = renderToStaticMarkup(
      React.createElement(LazyViewBoundary, {
        locale: 'ru',
        resetKey: 'none:spreads',
        children: React.createElement(NeverResolved),
      })
    );

    expect(html).toContain(UI_COPY.ru.common.loadingScreen);
  });

  it('performs 2 automatic retries before recovering or surfacing error in loadWithAutoRetry', async () => {
    let calls = 0;
    const result = await loadWithAutoRetry(
      async ({ attempt, generation }) => {
        calls += 1;
        expect(generation).toBe(0);
        if (attempt < 2) {
          throw new Error(`Transient error ${attempt}`);
        }
        return 'ok-on-3rd';
      },
      { maxAutoRetries: 2, retryDelayMs: 0 }
    );
    expect(result).toBe('ok-on-3rd');
    expect(calls).toBe(3);

    const alwaysFail = vi.fn(async () => {
      throw new Error('Persistent network drop');
    });
    await expect(
      loadWithAutoRetry(alwaysFail, { maxAutoRetries: 2, retryDelayMs: 0 })
    ).rejects.toThrow('Persistent network drop');
    expect(alwaysFail).toHaveBeenCalledTimes(3);
  });

  it('appends and updates retry query version parameter cleanly on module URLs', () => {
    expect(appendRetryQueryParam('/assets/SpreadsView-abc.js', 0)).toBe('/assets/SpreadsView-abc.js');
    expect(appendRetryQueryParam('/assets/SpreadsView-abc.js', 1)).toBe(
      '/assets/SpreadsView-abc.js?retry=1'
    );
    expect(appendRetryQueryParam('/assets/SpreadsView-abc.js?v=2#frag', 3)).toBe(
      '/assets/SpreadsView-abc.js?v=2&retry=3#frag'
    );
  });

  it('recreates the React.lazy wrapper on manual Retry generation bump and triggers reload callback', async () => {
    const createdLazyFactories: Array<() => Promise<{ default: React.ComponentType }>> = [];
    const mockLazy = vi.fn((factory: () => Promise<{ default: React.ComponentType }>) => {
      createdLazyFactories.push(factory);
      const MockLazyComp: React.FC = () => React.createElement('div', null, 'loaded');
      return MockLazyComp;
    }) as unknown as typeof lazy;

    const loader = vi.fn(async ({ generation, attempt }: { generation: number; attempt: number }) => {
      if (generation === 0) {
        throw new Error(`chunk fail gen=${generation} attempt=${attempt}`);
      }
      return { default: () => React.createElement('div', null, 'recovered') };
    });

    const RetryableView = lazyWithRetry(loader, {
      maxAutoRetries: 2,
      retryDelayMs: 0,
      lazyImpl: mockLazy,
    });

    // Render under generation 0 -> creates first lazy wrapper and fails after 2 auto-retries (3 attempts)
    renderToStaticMarkup(
      React.createElement(
        LazyRetryContext.Provider,
        { value: 0 },
        React.createElement(RetryableView)
      )
    );
    expect(mockLazy).toHaveBeenCalledTimes(1);
    await expect(createdLazyFactories[0]()).rejects.toThrow('chunk fail gen=0 attempt=2');
    expect(loader).toHaveBeenCalledTimes(3);

    // Simulate ErrorBoundary manual retry (increments retryToken -> generation 1) and page reload callback
    const reloadMock = vi.fn();
    const boundary = new LazyViewErrorBoundary({
      locale: 'uk',
      resetKey: 'none:spreads',
      onReload: reloadMock,
      children: React.createElement('div'),
    });
    expect(LazyViewErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });
    boundary.setState = vi.fn((updater) => {
      const next = typeof updater === 'function' ? updater(boundary.state) : updater;
      boundary.state = { ...boundary.state, ...next };
    }) as typeof boundary.setState;

    boundary.handleRetry();
    expect(boundary.state).toEqual({ hasError: false, retryToken: 1 });

    // Render under updated generation 1 -> recreates a NEW React.lazy wrapper and recovers!
    renderToStaticMarkup(
      React.createElement(
        LazyRetryContext.Provider,
        { value: boundary.state.retryToken },
        React.createElement(RetryableView)
      )
    );
    expect(mockLazy).toHaveBeenCalledTimes(2);
    const recovered = await createdLazyFactories[1]();
    expect(recovered.default).toBeTypeOf('function');
    expect(loader).toHaveBeenCalledTimes(4);

    boundary.handleReload();
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('calls lazyImpl only once across repeated renders with the same generation and recreates only on a new generation', () => {
    const mockLazy = vi.fn(() => {
      const MockComp: React.FC<{ marker: string }> = ({ marker }) =>
        React.createElement('div', null, marker);
      return MockComp;
    }) as unknown as typeof lazy;

    const RetryableComp = lazyWithRetry(
      async () => ({
        default: ({ marker }: { marker: string }) => React.createElement('div', null, marker),
      }),
      { lazyImpl: mockLazy, retryDelayMs: 0 }
    );

    const firstRender = renderToStaticMarkup(
      React.createElement(
        LazyRetryContext.Provider,
        { value: 0 },
        React.createElement(RetryableComp, { marker: 'render-1' })
      )
    );
    const secondRender = renderToStaticMarkup(
      React.createElement(
        LazyRetryContext.Provider,
        { value: 0 },
        React.createElement(RetryableComp, { marker: 'render-2' })
      )
    );

    expect(firstRender).toContain('render-1');
    expect(secondRender).toContain('render-2');
    expect(mockLazy).toHaveBeenCalledTimes(1);

    const nextGenRender = renderToStaticMarkup(
      React.createElement(
        LazyRetryContext.Provider,
        { value: 1 },
        React.createElement(RetryableComp, { marker: 'render-3' })
      )
    );
    expect(nextGenRender).toContain('render-3');
    expect(mockLazy).toHaveBeenCalledTimes(2);
  });

  it('renders a lazy screen to completion using real React.lazy and an immediately resolving import() without infinite loading', async () => {
    const LazyShopView = lazyWithRetry(
      () => import('../views/ShopView').then((m) => ({ default: m.ShopView })),
      { maxAutoRetries: 0, retryDelayMs: 0 }
    );

    const streamErrors: unknown[] = [];
    const stream = await renderToReadableStream(
      React.createElement(LazyViewBoundary, {
        locale: 'ru',
        resetKey: 'none:shop',
        children: React.createElement(LazyShopView, { locale: 'ru' }),
      }),
      {
        onError(error) {
          streamErrors.push(error);
        },
      }
    );
    await stream.allReady;
    const html = await new Response(stream).text();

    expect(streamErrors).toEqual([]);
    expect(html).toContain(UI_COPY.ru.shop.title);
    expect(html).not.toContain(UI_COPY.ru.common.chunkLoadErrorTitle);
  });
});
