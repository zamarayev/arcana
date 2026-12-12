import React, { lazy } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import appSource from '../App.tsx?raw';
import { LazyViewBoundary, LazyViewFallback } from '../components/LazyViewBoundary';
import { UI_COPY } from '../i18n/translations';

describe('Secondary screen code splitting & LazyViewBoundary', () => {
  it('keeps HomeView eagerly imported while lazy-loading all 7 secondary views in App.tsx', () => {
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
        new RegExp(`const\\s+${viewName}\\s*=\\s*lazy\\([\\s\\S]*?import\\(['"]\\.\\/views\\/${viewName}['"]\\)`)
      );
    }

    expect(appSource).toContain('<LazyViewBoundary');
  });

  it('renders localized Suspense fallback strings cleanly in RU, UK, and EN', () => {
    for (const locale of ['ru', 'uk', 'en'] as const) {
      const html = renderToStaticMarkup(React.createElement(LazyViewFallback, { locale }));
      expect(html).toContain('role="status"');
      expect(html).toContain(UI_COPY[locale].common.loadingScreen);
      expect(UI_COPY[locale].common.chunkLoadErrorTitle.length).toBeGreaterThan(0);
      expect(UI_COPY[locale].common.chunkLoadErrorBody.length).toBeGreaterThan(0);
      expect(UI_COPY[locale].common.retry.length).toBeGreaterThan(0);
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
});
