import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReadingRecord } from '../domain/types';
import {
  DEFAULT_SETTINGS,
  StorageError,
  exportAllLocalData,
  importLocalData,
  loadReadings,
  loadSettings,
  loadSyncQueueCount,
  saveSettings,
  softDeleteReading,
  upsertReading,
  wipeAllLocalData,
} from './storage';

const FALLBACK_KEY = 'arcana_fallback_state_v1';

function createMemoryStorage(options?: { throwOnSet?: Error; throwOnRemove?: Error }) {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (options?.throwOnSet) {
        throw options.throwOnSet;
      }
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      if (options?.throwOnRemove) {
        throw options.throwOnRemove;
      }
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

function makeReading(id: string, createdAt = '2026-06-01T10:00:00.000Z'): ReadingRecord {
  return {
    id,
    kind: 'daily',
    spreadId: 'daily-card',
    spreadVersion: '1.0.0',
    spreadName: { ru: 'Карта дня', uk: 'Карта дня', en: 'Daily Card' },
    traditionId: 'arcana_editorial',
    cards: [
      {
        positionId: 'pos-1',
        positionKey: 'general',
        positionName: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
        positionDescription: { ru: 'Фокус дня', uk: 'Фокус дня', en: 'Daily focus' },
        cardId: 'major-00-fool',
        cardName: { ru: 'Шут', uk: 'Блазень', en: 'The Fool' },
        orientation: 'upright',
        revealOrder: 1,
        interpretationSnapshot: { ru: 'Новый путь', uk: 'Новий шлях', en: 'Fresh path' },
      },
    ],
    note: 'Заметка',
    tags: ['daily'],
    isFavorite: false,
    createdAt,
    updatedAt: createdAt,
    revision: 1,
    syncStatus: 'local-only',
  };
}

interface MockTxBehavior {
  mode: 'complete' | 'error' | 'abort' | 'req_error' | 'throw_on_tx';
  error?: unknown;
}

function createMockIndexedDB(options?: {
  openBehavior?: 'success' | 'error' | 'blocked';
  txBehavior?: MockTxBehavior;
  initialReadings?: ReadingRecord[];
}) {
  const stores: Record<string, Map<string, unknown>> = {
    readings: new Map(
      (options?.initialReadings ?? []).map((r) => [r.id, r])
    ),
    settings: new Map(),
    sync_queue: new Map(),
  };

  const openBehavior = options?.openBehavior ?? 'success';
  const txBehavior: MockTxBehavior = options?.txBehavior ?? { mode: 'complete' };

  const makeRequest = <T,>(resultValue?: T) => {
    const req: {
      result: T | undefined;
      error: unknown;
      onsuccess: ((ev?: unknown) => void) | null;
      onerror: ((ev?: unknown) => void) | null;
    } = {
      result: resultValue,
      error: txBehavior.error ?? new Error('IDB request error'),
      onsuccess: null,
      onerror: null,
    };
    return req;
  };

  const db = {
    objectStoreNames: {
      contains: (name: string) => name in stores,
    },
    createObjectStore: (name: string) => {
      if (!stores[name]) stores[name] = new Map();
      return {};
    },
    onversionchange: null as (() => void) | null,
    close: vi.fn(),
    transaction: (storeNames: string | string[]) => {
      if (txBehavior.mode === 'throw_on_tx') {
        throw txBehavior.error ?? new Error('InvalidStateError: database closing');
      }
      const names = Array.isArray(storeNames) ? storeNames : [storeNames];
      for (const n of names) {
        if (!stores[n]) stores[n] = new Map();
      }
      const tx: {
        error: unknown;
        oncomplete: ((ev?: unknown) => void) | null;
        onerror: ((ev?: unknown) => void) | null;
        onabort: ((ev?: unknown) => void) | null;
        objectStore: (name: string) => {
          get: (key: string) => ReturnType<typeof makeRequest>;
          getAll: () => ReturnType<typeof makeRequest>;
          put: (value: Record<string, unknown>) => ReturnType<typeof makeRequest>;
          clear: () => ReturnType<typeof makeRequest>;
        };
      } = {
        error: txBehavior.error ?? new Error('IDB tx error'),
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: (name: string) => {
          const store = stores[name];
          return {
            get: (key: string) => {
              const req = makeRequest(store.get(key));
              queueMicrotask(() => {
                if (txBehavior.mode === 'req_error') {
                  req.onerror?.();
                } else if (txBehavior.mode === 'error') {
                  tx.onerror?.();
                } else if (txBehavior.mode === 'abort') {
                  tx.onabort?.();
                } else {
                  req.onsuccess?.();
                }
              });
              return req;
            },
            getAll: () => {
              const req = makeRequest(Array.from(store.values()));
              queueMicrotask(() => {
                if (txBehavior.mode === 'req_error') {
                  req.onerror?.();
                } else if (txBehavior.mode === 'error') {
                  tx.onerror?.();
                } else if (txBehavior.mode === 'abort') {
                  tx.onabort?.();
                } else {
                  req.onsuccess?.();
                }
              });
              return req;
            },
            put: (value: Record<string, unknown>) => {
              const req = makeRequest(undefined);
              if (txBehavior.mode === 'complete') {
                const key = String(value.id ?? value.key ?? '');
                store.set(key, value);
              }
              return req;
            },
            clear: () => {
              const req = makeRequest(undefined);
              if (txBehavior.mode === 'complete') {
                store.clear();
              }
              return req;
            },
          };
        },
      };

      queueMicrotask(() => {
        if (txBehavior.mode === 'complete') {
          tx.oncomplete?.();
        } else if (txBehavior.mode === 'error' || txBehavior.mode === 'req_error') {
          tx.onerror?.();
        } else if (txBehavior.mode === 'abort') {
          tx.onabort?.();
        }
      });

      return tx;
    },
  };

  return {
    stores,
    indexedDB: {
      open: () => {
        const req: {
          result: typeof db;
          error: unknown;
          onupgradeneeded: (() => void) | null;
          onsuccess: (() => void) | null;
          onerror: (() => void) | null;
          onblocked: (() => void) | null;
        } = {
          result: db,
          error: new Error('IDB open blocked or denied'),
          onupgradeneeded: null,
          onsuccess: null,
          onerror: null,
          onblocked: null,
        };
        queueMicrotask(() => {
          if (openBehavior === 'blocked') {
            req.onblocked?.();
          } else if (openBehavior === 'error') {
            req.onerror?.();
          } else {
            req.onupgradeneeded?.();
            req.onsuccess?.();
          }
        });
        return req;
      },
    },
  };
}

describe('Local Storage Reliability (IndexedDB + Fallback)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('throws StorageError("quota_exceeded") instead of swallowing QuotaExceededError in localStorage fallback', async () => {
    const quotaErr = Object.assign(new Error('Quota exceeded'), {
      name: 'QuotaExceededError',
      code: 22,
    });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage({ throwOnSet: quotaErr }),
    });

    await expect(saveSettings(DEFAULT_SETTINGS)).rejects.toMatchObject({
      name: 'StorageError',
      code: 'quota_exceeded',
    });

    await expect(upsertReading(makeReading('r-quota'), false)).rejects.toBeInstanceOf(StorageError);
  });

  it('falls back cleanly to localStorage when IndexedDB open triggers onblocked (never hangs)', async () => {
    const mock = createMockIndexedDB({ openBehavior: 'blocked' });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    const customSettings = { ...DEFAULT_SETTINGS, locale: 'uk' as const };
    await saveSettings(customSettings);
    await upsertReading(makeReading('r-blocked'), true);

    const loadedSettings = await loadSettings();
    const loadedReadings = await loadReadings();
    const queueCount = await loadSyncQueueCount();

    expect(loadedSettings.locale).toBe('uk');
    expect(loadedReadings.map((r) => r.id)).toEqual(['r-blocked']);
    expect(queueCount).toBe(1);
  });

  it('rejects saveSettings, upsertReading, and wipeAllLocalData on IndexedDB tx.onerror and tx.onabort', async () => {
    const quotaErr = Object.assign(new Error('IDB quota hit'), {
      name: 'QuotaExceededError',
    });

    // 1. tx.onerror with QuotaExceededError -> rejects with quota_exceeded
    const quotaMock = createMockIndexedDB({
      txBehavior: { mode: 'error', error: quotaErr },
    });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: quotaMock.indexedDB,
    });

    await expect(saveSettings(DEFAULT_SETTINGS)).rejects.toMatchObject({
      code: 'quota_exceeded',
    });
    await expect(upsertReading(makeReading('r-fail-1'), false)).rejects.toMatchObject({
      code: 'quota_exceeded',
    });

    // 2. tx.onabort -> rejects with idb_transaction_aborted (never hangs or resolves void)
    const abortMock = createMockIndexedDB({
      txBehavior: { mode: 'abort', error: new Error('Aborted') },
    });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: abortMock.indexedDB,
    });

    await expect(saveSettings(DEFAULT_SETTINGS)).rejects.toMatchObject({
      code: 'idb_transaction_aborted',
    });
    await expect(upsertReading(makeReading('r-abort'), true)).rejects.toMatchObject({
      code: 'idb_transaction_aborted',
    });
    await expect(wipeAllLocalData()).rejects.toMatchObject({
      code: 'idb_transaction_aborted',
    });
  });

  it('recovers readings, settings, and syncQueue count from localStorage fallback when IndexedDB reads fail', async () => {
    const ls = createMemoryStorage();
    ls.setItem(
      FALLBACK_KEY,
      JSON.stringify({
        readings: [makeReading('fallback-r1', '2026-07-01T08:00:00.000Z')],
        settings: { ...DEFAULT_SETTINGS, locale: 'en', displayName: 'FallbackReader' },
        syncQueue: [
          {
            id: 'op-1',
            entityType: 'reading',
            entityId: 'fallback-r1',
            operation: 'upsert',
            revision: 1,
            status: 'pending',
            attempts: 0,
            createdAt: '2026-07-01T08:00:00.000Z',
          },
        ],
      })
    );

    // Simulate req.onerror / tx.onerror on reads
    const errMock = createMockIndexedDB({
      txBehavior: { mode: 'req_error', error: new Error('Read failed') },
    });
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: errMock.indexedDB,
    });

    const settings = await loadSettings();
    const readings = await loadReadings();
    const syncCount = await loadSyncQueueCount();

    expect(settings.locale).toBe('en');
    expect(settings.displayName).toBe('FallbackReader');
    expect(readings).toHaveLength(1);
    expect(readings[0].id).toBe('fallback-r1');
    expect(syncCount).toBe(1);

    // Also simulate db.transaction() throwing synchronously (e.g., InvalidStateError)
    const throwMock = createMockIndexedDB({
      txBehavior: { mode: 'throw_on_tx', error: new Error('InvalidStateError') },
    });
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: throwMock.indexedDB,
    });

    expect((await loadReadings()).map((r) => r.id)).toEqual(['fallback-r1']);
  });

  it('ignores corrupted fallback JSON safely and skips invalid records during importLocalData', async () => {
    const ls = createMemoryStorage();
    ls.setItem(FALLBACK_KEY, '{not-valid-json');
    vi.stubGlobal('window', { localStorage: ls });

    expect(await loadReadings()).toEqual([]);
    expect((await loadSettings()).locale).toBe(DEFAULT_SETTINGS.locale);

    const payload = JSON.stringify({
      app: 'ARCANA',
      schemaVersion: 2,
      settings: { locale: 'en' },
      readings: [
        makeReading('valid-1'),
        { id: '', cards: [] }, // invalid reading entry
      ],
    });

    const imported = await importLocalData(payload);
    expect(imported.readingsCount).toBe(1);
    expect(imported.settings?.locale).toBe('en');

    const readings = await loadReadings();
    expect(readings.map((r) => r.id)).toEqual(['valid-1']);
  });

  it('persists, soft-deletes, exports, and wipes records cleanly in IndexedDB mode', async () => {
    const mock = createMockIndexedDB({ openBehavior: 'success', txBehavior: { mode: 'complete' } });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    const reading = makeReading('idb-reading-1');
    await upsertReading(reading, true);
    expect(await loadReadings()).toHaveLength(1);
    expect(await loadSyncQueueCount()).toBe(1);

    const exported = await exportAllLocalData();
    expect(exported).toContain('idb-reading-1');

    await softDeleteReading(reading, true);
    expect(await loadReadings()).toHaveLength(0);
    expect(await loadSyncQueueCount()).toBe(2);

    await wipeAllLocalData();
    expect(await loadReadings()).toHaveLength(0);
    expect(await loadSyncQueueCount()).toBe(0);
  });
});
