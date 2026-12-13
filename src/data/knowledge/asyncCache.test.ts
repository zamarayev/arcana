import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CardInterpretationBlocks } from '../../components/CardInterpretationBlocks';
import { InterpretationSettingsPanel } from '../../components/InterpretationSettingsPanel';
import {
  KnowledgeErrorNotice,
  KnowledgeLoadingNotice,
} from '../../components/KnowledgeStateNotice';
import { ReadingSynthesisPanel } from '../../components/ReadingSynthesisPanel';
import type { InterpretationConfigSnapshot } from '../../domain/types';
import { UI_COPY } from '../../i18n/translations';
import { DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG } from '../../infrastructure/encyclopediaReview';
import { EncyclopediaView } from '../../views/EncyclopediaView';
import appSource from '../../App.tsx?raw';
import cardsSource from '../cards.ts?raw';
import homeViewSource from '../../views/HomeView.tsx?raw';
import knowledgeAdapterSource from '../../adapters/knowledgeAdapter.ts?raw';
import knowledgeIndexSource from './index.ts?raw';
import { getLoadedCardsCatalogIfCached, loadCardsCatalog } from '../cards';
import { loadCorrespondences } from './correspondencesAndPsychology';
import {
  createAsyncCache,
  createKeyedAsyncCache,
  resetAllKnowledgeCaches,
} from './asyncCache';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('ARCANA Batch 6B.3 — Async Knowledge Cache, Retry & UI States', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    resetAllKnowledgeCaches();
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    resetAllKnowledgeCaches();
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('1. Deduplicates concurrent async loads, caches resolved value, and clears in-flight on error for retry', async () => {
    let calls = 0;
    let shouldFail = true;

    const cache = createAsyncCache(async () => {
      calls += 1;
      await Promise.resolve();
      if (shouldFail) {
        throw new Error('simulated chunk load failure');
      }
      return { loadedRun: calls };
    });

    expect(cache.getIfLoaded()).toBeUndefined();

    // Concurrent failing calls share one in-flight promise
    const failResults = await Promise.allSettled([cache.load(), cache.load()]);
    expect(calls).toBe(1);
    expect(failResults.every((r) => r.status === 'rejected')).toBe(true);
    expect(cache.getIfLoaded()).toBeUndefined();

    // Subsequent retry succeeds and caches resolved reference
    shouldFail = false;
    const [firstOk, secondOk] = await Promise.all([cache.load(), cache.load()]);
    expect(calls).toBe(2);
    expect(firstOk).toBe(secondOk);
    expect(firstOk.loadedRun).toBe(2);
    expect(cache.getIfLoaded()).toBe(firstOk);

    // Cached repeat call does not invoke loader again
    const thirdOk = await cache.load();
    expect(calls).toBe(2);
    expect(thirdOk).toBe(firstOk);

    // Reset clears cached value and forces fresh load
    cache.reset();
    expect(cache.getIfLoaded()).toBeUndefined();
    const afterReset = await cache.load();
    expect(calls).toBe(3);
    expect(afterReset.loadedRun).toBe(3);
  });

  it('2. Keyed async cache isolates keys, retries failed keys, and bounds memory usage', async () => {
    const callsByKey: Record<string, number> = {};
    const failingKeys = new Set<string>(['b']);

    const keyed = createKeyedAsyncCache<[string], { key: string; run: number }>(async (k) => {
      callsByKey[k] = (callsByKey[k] ?? 0) + 1;
      await Promise.resolve();
      if (failingKeys.has(k)) {
        throw new Error(`failed:${k}`);
      }
      return { key: k, run: callsByKey[k] };
    }, 2);

    const [a1, a2] = await Promise.all([keyed.load('a', 'a'), keyed.load('a', 'a')]);
    expect(a1).toBe(a2);
    expect(callsByKey['a']).toBe(1);

    await expect(keyed.load('b', 'b')).rejects.toThrow('failed:b');
    expect(keyed.getIfLoaded('b')).toBeUndefined();

    failingKeys.delete('b');
    const bOk = await keyed.load('b', 'b');
    expect(callsByKey['b']).toBe(2);
    expect(bOk.key).toBe('b');

    // Adding 'c' evicts oldest key ('a') because maxEntries = 2
    const cOk = await keyed.load('c', 'c');
    expect(cOk.key).toBe('c');
    expect(keyed.getIfLoaded('a')).toBeUndefined();
    expect(keyed.getIfLoaded('b')).toBe(bOk);
    expect(keyed.getIfLoaded('c')).toBe(cOk);
  });

  it('3. Real async knowledge loaders deduplicate concurrent calls and reset cleanly', async () => {
    expect(getLoadedCardsCatalogIfCached()).toBeUndefined();

    const [catA, catB, corrA, corrB] = await Promise.all([
      loadCardsCatalog(),
      loadCardsCatalog(),
      loadCorrespondences(),
      loadCorrespondences(),
    ]);

    expect(catA).toBe(catB);
    expect(catA.allCards).toHaveLength(78);
    expect(getLoadedCardsCatalogIfCached()).toBe(catA);
    expect(corrA).toBe(corrB);
    expect(corrA.length).toBeGreaterThan(0);

    resetAllKnowledgeCaches();
    expect(getLoadedCardsCatalogIfCached()).toBeUndefined();
  });

  it('4. Renders explicit localized loading & error+retry states across RU/UK/EN when cache is cold', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const primaryCfg: InterpretationConfigSnapshot = {
      baseInterpretationSystem: 'rws',
      enabledAdditionalTraditions: [],
      interpretationDisplayMode: 'primary',
    };
    const samplePair = [
      {
        positionId: 'p1',
        positionKey: 'present',
        positionName: { ru: 'Сейчас', uk: 'Зараз', en: 'Present' },
        positionDescription: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
        cardId: 'major-00-fool',
        cardName: { ru: 'Шут', uk: 'Блазень', en: 'The Fool' },
        orientation: 'upright' as const,
        revealOrder: 1,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
      {
        positionId: 'p2',
        positionKey: 'advice',
        positionName: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        positionDescription: { ru: 'Совет', uk: 'Порада', en: 'Advice' },
        cardId: 'major-01-magician',
        cardName: { ru: 'Маг', uk: 'Маг', en: 'The Magician' },
        orientation: 'upright' as const,
        revealOrder: 2,
        interpretationSnapshot: { ru: '', uk: '', en: '' },
      },
    ];

    for (const loc of ['ru', 'uk', 'en'] as const) {
      resetAllKnowledgeCaches();
      const t = UI_COPY[loc].common;

      const blockHtml = renderToStaticMarkup(
        React.createElement(CardInterpretationBlocks, {
          locale: loc,
          config: primaryCfg,
          orientation: 'upright',
          cardId: 'major-00-fool',
        })
      );
      expect(blockHtml).toContain('role="status"');
      expect(blockHtml).toContain(t.loadingKnowledge);

      const synthHtml = renderToStaticMarkup(
        React.createElement(ReadingSynthesisPanel, {
          cards: samplePair,
          interpretationConfig: primaryCfg,
          contextKey: 'general',
          locale: loc,
        })
      );
      expect(synthHtml).toContain('role="status"');
      expect(synthHtml).toContain(t.loadingKnowledge);

      const panelHtml = renderToStaticMarkup(
        React.createElement(InterpretationSettingsPanel, {
          locale: loc,
          config: DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG,
          onSelectBaseSystem: () => {},
          onSelectDisplayMode: () => {},
          onToggleAdditional: () => {},
          onSelectStandalone: () => {},
        })
      );
      expect(panelHtml).toContain(t.loadingKnowledge);

      const encHtml = renderToStaticMarkup(
        React.createElement(EncyclopediaView, {
          locale: loc,
          onBack: () => {},
        })
      );
      expect(encHtml).toContain(t.loadingKnowledge);

      const loadingHtml = renderToStaticMarkup(
        React.createElement(KnowledgeLoadingNotice, { locale: loc })
      );
      expect(loadingHtml).toContain('role="status"');
      expect(loadingHtml).toContain(t.loadingKnowledge);

      const errorHtml = renderToStaticMarkup(
        React.createElement(KnowledgeErrorNotice, { locale: loc, onRetry: () => {} })
      );
      expect(errorHtml).toContain('role="alert"');
      expect(errorHtml).toContain(t.knowledgeErrorTitle);
      expect(errorHtml).toContain(t.knowledgeErrorBody);
      expect(errorHtml).toContain(t.retry);

      if (loc === 'uk') {
        expect(`${loadingHtml} ${errorHtml}`).not.toMatch(/[ыэёъЫЭЁЪ]/);
      }
      if (loc === 'en') {
        expect(`${loadingHtml} ${errorHtml}`).not.toMatch(/[\u0400-\u04FF]/);
      }
    }

    consoleErrorSpy.mockRestore();
  });

  it('5. Enforces async-only bundle hygiene without parallel synchronous heavy knowledge exports', () => {
    const combinedRuntimeSources = [
      appSource,
      homeViewSource,
      cardsSource,
      knowledgeAdapterSource,
      knowledgeIndexSource,
    ].join('\n');

    expect(combinedRuntimeSources).not.toMatch(/\bALL_CARDS\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bCARDS_BY_ID\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bKNOWLEDGE_PACKAGE_V4\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bSYNTHESIS_RULES_V4\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bBASE_INTERPRETATIONS_V4\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bINTERPRETATIONS_V4\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bSUPPLEMENT_V41\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bV42_THEMATIC_RECORDS\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bV42_PSYCHOLOGY_RECORDS\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bV42_CORRESPONDENCE_RECORDS\b/);
    expect(combinedRuntimeSources).not.toMatch(/\bV42_COMBINATION_RECORDS\b/);
  });
});
