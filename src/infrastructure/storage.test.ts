import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { ReadingRecord } from '../domain/types';
import {
  DEFAULT_SETTINGS,
  StorageError,
  closeDatabaseConnection,
  exportAllLocalData,
  importLocalData,
  loadReadings,
  loadSettings,
  loadSyncQueueCount,
  normalizeInterpretationSettings,
  saveSettings,
  softDeleteReading,
  toggleAdditionalTraditionSetting,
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

function makeReading(
  id: string,
  createdAt = '2026-06-01T10:00:00.000Z',
  overrides?: Partial<ReadingRecord>
): ReadingRecord {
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
    ...overrides,
  };
}

interface MockTxBehavior {
  mode:
    | 'complete'
    | 'error'
    | 'abort'
    | 'req_error'
    | 'throw_on_tx'
    | 'readonly_ok_write_fail'
    | 'malformed_result_throw';
  error?: unknown;
}

function createMockIndexedDB(options?: {
  openBehavior?: 'success' | 'error' | 'blocked';
  txBehavior?: MockTxBehavior;
  initialReadings?: ReadingRecord[];
}) {
  const stores: Record<string, Map<string, unknown>> = {
    readings: new Map((options?.initialReadings ?? []).map((r) => [r.id, r])),
    settings: new Map(),
    sync_queue: new Map(),
  };

  const openBehavior = options?.openBehavior ?? 'success';
  const txBehavior: MockTxBehavior = options?.txBehavior ?? { mode: 'complete' };
  let openCalls = 0;
  let transactionCalls = 0;

  const makeRequest = <T,>(resultValue?: T, forceThrowingGetter = false) => {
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
    if (forceThrowingGetter) {
      Object.defineProperty(req, 'result', {
        get() {
          throw new Error('Unexpected corrupted IDB cursor/result');
        },
      });
    }
    return req;
  };

  const closeSpy = vi.fn();
  const db = {
    objectStoreNames: {
      contains: (name: string) => name in stores,
    },
    createObjectStore: (name: string) => {
      if (!stores[name]) stores[name] = new Map();
      return {};
    },
    onversionchange: null as (() => void) | null,
    onclose: null as (() => void) | null,
    close: closeSpy,
    transaction: (storeNames: string | string[], mode: IDBTransactionMode = 'readonly') => {
      transactionCalls += 1;
      if (txBehavior.mode === 'throw_on_tx') {
        throw txBehavior.error ?? new Error('InvalidStateError: database closing');
      }
      const names = Array.isArray(storeNames) ? storeNames : [storeNames];
      for (const n of names) {
        if (!stores[n]) stores[n] = new Map();
      }

      const effectiveMode =
        txBehavior.mode === 'readonly_ok_write_fail'
          ? mode === 'readonly'
            ? 'complete'
            : 'error'
          : txBehavior.mode;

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
              const req = makeRequest(
                store.get(key),
                effectiveMode === 'malformed_result_throw'
              );
              queueMicrotask(() => {
                if (effectiveMode === 'req_error') {
                  req.onerror?.();
                } else if (effectiveMode === 'error') {
                  tx.onerror?.();
                } else if (effectiveMode === 'abort') {
                  tx.onabort?.();
                } else {
                  req.onsuccess?.();
                }
              });
              return req;
            },
            getAll: () => {
              const req = makeRequest(
                Array.from(store.values()),
                effectiveMode === 'malformed_result_throw'
              );
              queueMicrotask(() => {
                if (effectiveMode === 'req_error') {
                  req.onerror?.();
                } else if (effectiveMode === 'error') {
                  tx.onerror?.();
                } else if (effectiveMode === 'abort') {
                  tx.onabort?.();
                } else {
                  req.onsuccess?.();
                }
              });
              return req;
            },
            put: (value: Record<string, unknown>) => {
              const req = makeRequest(undefined);
              if (effectiveMode === 'complete') {
                const key = String(value.id ?? value.key ?? '');
                store.set(key, value);
              }
              return req;
            },
            clear: () => {
              const req = makeRequest(undefined);
              if (effectiveMode === 'complete') {
                store.clear();
              }
              return req;
            },
          };
        },
      };

      queueMicrotask(() => {
        if (effectiveMode === 'complete' || effectiveMode === 'malformed_result_throw') {
          tx.oncomplete?.();
        } else if (effectiveMode === 'error' || effectiveMode === 'req_error') {
          tx.onerror?.();
        } else if (effectiveMode === 'abort') {
          tx.onabort?.();
        }
      });

      return tx;
    },
  };

  return {
    stores,
    db,
    closeSpy,
    getOpenCalls: () => openCalls,
    getTransactionCalls: () => transactionCalls,
    indexedDB: {
      open: () => {
        openCalls += 1;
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
    closeDatabaseConnection();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    closeDatabaseConnection();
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

  it('persists writes to localStorage fallback when IndexedDB fails (quota/error/abort), and throws StorageError only if fallback also fails', async () => {
    const quotaErr = Object.assign(new Error('IDB quota hit'), {
      name: 'QuotaExceededError',
    });

    // 1. IDB tx fails with QuotaExceededError, localStorage works -> saves to fallback cleanly
    const quotaMock = createMockIndexedDB({
      txBehavior: { mode: 'readonly_ok_write_fail', error: quotaErr },
    });
    const ls = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: quotaMock.indexedDB,
    });

    await expect(saveSettings({ ...DEFAULT_SETTINGS, locale: 'uk' })).resolves.toBeUndefined();
    await expect(upsertReading(makeReading('r-fb-save'), true)).resolves.toBeUndefined();

    expect(ls.getItem(FALLBACK_KEY)).not.toBeNull();
    expect((await loadSettings()).locale).toBe('uk');
    expect((await loadReadings()).map((r) => r.id)).toEqual(['r-fb-save']);
    expect(await loadSyncQueueCount()).toBe(1);

    // 2. IDB tx aborts AND localStorage also fails -> rejects with StorageError
    const abortBothMock = createMockIndexedDB({
      txBehavior: { mode: 'abort', error: new Error('Aborted') },
    });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage({ throwOnSet: quotaErr }),
      indexedDB: abortBothMock.indexedDB,
    });

    await expect(saveSettings(DEFAULT_SETTINGS)).rejects.toMatchObject({
      name: 'StorageError',
      code: 'quota_exceeded',
    });
    await expect(upsertReading(makeReading('r-abort-both'), true)).rejects.toMatchObject({
      name: 'StorageError',
      code: 'quota_exceeded',
    });

    // 3. wipeAllLocalData still rejects if IDB clear aborts (does not fail silently)
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: abortBothMock.indexedDB,
    });
    await expect(wipeAllLocalData()).rejects.toMatchObject({
      code: 'idb_transaction_aborted',
    });
  });

  it('recovers from exceptions thrown inside req.onsuccess without hanging Promises (defect e)', async () => {
    const ls = createMemoryStorage();
    ls.setItem(
      FALLBACK_KEY,
      JSON.stringify({
        readings: [makeReading('safe-fallback', '2026-08-01T09:00:00.000Z')],
        settings: { ...DEFAULT_SETTINGS, locale: 'uk' },
        syncQueue: [
          {
            id: 'op-e1',
            entityType: 'reading',
            entityId: 'safe-fallback',
            operation: 'upsert',
            revision: 1,
            status: 'pending',
            attempts: 0,
            createdAt: '2026-08-01T09:00:00.000Z',
          },
        ],
      })
    );

    const throwInSuccessMock = createMockIndexedDB({
      txBehavior: { mode: 'malformed_result_throw' },
    });
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: throwInSuccessMock.indexedDB,
    });

    await expect(loadSettings()).resolves.toMatchObject({ locale: 'uk' });
    await expect(loadReadings()).resolves.toHaveLength(1);
    await expect(loadSyncQueueCount()).resolves.toBe(1);
  });

  it('reuses a single IndexedDB connection across operations & importLocalData, and closes cleanly on versionchange (defect d)', async () => {
    const mock = createMockIndexedDB({ openBehavior: 'success', txBehavior: { mode: 'complete' } });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    await Promise.all([loadSettings(), loadReadings()]);
    await upsertReading(makeReading('single-conn-1'), false);

    const payload = JSON.stringify({
      app: 'ARCANA',
      schemaVersion: 2,
      readings: [
        makeReading('batch-1', '2026-06-01T10:00:00.000Z'),
        makeReading('batch-2', '2026-06-02T10:00:00.000Z'),
        makeReading('batch-3', '2026-06-03T10:00:00.000Z'),
      ],
    });
    const txBeforeImport = mock.getTransactionCalls();
    const res = await importLocalData(payload);

    expect(res.readingsCount).toBe(3);
    expect(mock.getOpenCalls()).toBe(1);
    // Constant O(1) transactions for the whole batch (1 conflict-check read + 1 batch write)
    expect(mock.getTransactionCalls() - txBeforeImport).toBe(2);

    // Trigger versionchange -> closes connection cleanly, next read opens fresh handle
    mock.db.onversionchange?.();
    expect(mock.closeSpy).toHaveBeenCalledTimes(1);

    const loaded = await loadReadings();
    expect(loaded).toHaveLength(4);
    expect(mock.getOpenCalls()).toBe(2);
  });

  it('reconciles localStorage fallback data into IndexedDB upon recovery and clears fallback only after tx.oncomplete (defect g)', async () => {
    const ls = createMemoryStorage();
    ls.setItem(
      FALLBACK_KEY,
      JSON.stringify({
        readings: [
          makeReading('reconcile-new', '2026-09-01T10:00:00.000Z', { revision: 1, note: 'from fallback' }),
          makeReading('reconcile-conflict', '2026-09-02T10:00:00.000Z', {
            revision: 3,
            updatedAt: '2026-09-02T12:00:00.000Z',
            note: 'newer in fallback',
          }),
          makeReading('reconcile-stale', '2026-09-03T10:00:00.000Z', {
            revision: 1,
            note: 'older in fallback',
          }),
          makeReading('reconcile-deleted', '2026-09-04T10:00:00.000Z', {
            revision: 2,
            deletedAt: '2026-09-04T12:00:00.000Z',
          }),
        ],
        settings: { ...DEFAULT_SETTINGS, locale: 'en', displayName: 'RecoveredUser' },
        settingsUpdatedAt: '2026-09-05T10:00:00.000Z',
        syncQueue: [
          {
            id: 'op-fb-1',
            entityType: 'reading',
            entityId: 'reconcile-new',
            operation: 'upsert',
            revision: 1,
            status: 'pending',
            attempts: 0,
            createdAt: '2026-09-01T10:00:00.000Z',
          },
        ],
      })
    );

    // 1. While IDB writes still fail, fallback must NOT be cleared and merged data remains readable
    const writeFailMock = createMockIndexedDB({
      txBehavior: { mode: 'readonly_ok_write_fail' },
      initialReadings: [
        makeReading('reconcile-stale', '2026-09-03T10:00:00.000Z', {
          revision: 4,
          note: 'newer in IDB',
        }),
      ],
    });
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: writeFailMock.indexedDB,
    });

    const whileWriteFails = await loadReadings();
    expect(ls.getItem(FALLBACK_KEY)).not.toBeNull();
    expect(whileWriteFails.map((r) => r.id)).toEqual([
      'reconcile-stale',
      'reconcile-conflict',
      'reconcile-new',
    ]);
    expect(whileWriteFails.find((r) => r.id === 'reconcile-stale')?.note).toBe('newer in IDB');

    // 2. Once IDB recovers, fallback reconciles into IDB and clears FALLBACK_KEY
    const healthyMock = createMockIndexedDB({
      txBehavior: { mode: 'complete' },
      initialReadings: [
        makeReading('reconcile-conflict', '2026-09-02T10:00:00.000Z', {
          revision: 1,
          note: 'older in IDB',
        }),
        makeReading('reconcile-stale', '2026-09-03T10:00:00.000Z', {
          revision: 4,
          note: 'newer in IDB',
        }),
        makeReading('reconcile-deleted', '2026-09-04T10:00:00.000Z', {
          revision: 1,
        }),
      ],
    });
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: healthyMock.indexedDB,
    });

    const recoveredReadings = await loadReadings();
    const recoveredSettings = await loadSettings();
    const recoveredQueue = await loadSyncQueueCount();

    expect(ls.getItem(FALLBACK_KEY)).toBeNull();
    expect(recoveredReadings.map((r) => r.id)).toEqual([
      'reconcile-stale',
      'reconcile-conflict',
      'reconcile-new',
    ]);
    expect(recoveredReadings.find((r) => r.id === 'reconcile-conflict')?.note).toBe(
      'newer in fallback'
    );
    expect(recoveredReadings.find((r) => r.id === 'reconcile-stale')?.note).toBe('newer in IDB');
    // Tombstone preserved in IDB instead of resurrecting deleted record
    expect((healthyMock.stores.readings.get('reconcile-deleted') as ReadingRecord)?.deletedAt).toBeTruthy();
    expect(recoveredSettings.locale).toBe('en');
    expect(recoveredSettings.displayName).toBe('RecoveredUser');
    expect(recoveredQueue).toBe(1);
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
        { id: '', cards: [] },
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

  it('executes full IndexedDB CRUD, soft-delete, fallback reconciliation, and wipe against real fake-indexeddb', async () => {
    const ls = createMemoryStorage();
    const realIdb = new IDBFactory();

    // 1. Offline fallback write first while IndexedDB is unavailable
    vi.stubGlobal('window', { localStorage: ls });
    const offlineReading = makeReading('fake-idb-offline', '2026-10-01T10:00:00.000Z', {
      note: 'written offline',
    });
    await saveSettings({ ...DEFAULT_SETTINGS, locale: 'uk', displayName: 'Olena' });
    await upsertReading(offlineReading, true);
    expect(ls.getItem(FALLBACK_KEY)).not.toBeNull();

    // 2. Real fake-indexeddb mounts -> fallback reconciles cleanly into IDB & clears FALLBACK_KEY
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: realIdb,
    });

    const readingsAfterRecovery = await loadReadings();
    expect(readingsAfterRecovery.map((r) => r.id)).toEqual(['fake-idb-offline']);
    expect((await loadSettings()).displayName).toBe('Olena');
    expect(await loadSyncQueueCount()).toBe(1);
    expect(ls.getItem(FALLBACK_KEY)).toBeNull();

    // 3. Additional CRUD + soft delete + export + wipe on fake-indexeddb
    const second = makeReading('fake-idb-2', '2026-10-02T10:00:00.000Z');
    await upsertReading(second, true);
    expect(await loadReadings()).toHaveLength(2);
    expect(await loadSyncQueueCount()).toBe(2);

    await softDeleteReading(offlineReading, true);
    expect((await loadReadings()).map((r) => r.id)).toEqual(['fake-idb-2']);
    expect(await loadSyncQueueCount()).toBe(3);

    const exported = await exportAllLocalData();
    expect(exported).toContain('fake-idb-2');
    expect(exported).not.toContain('fake-idb-offline');

    await wipeAllLocalData();
    expect(await loadReadings()).toEqual([]);
    expect(await loadSyncQueueCount()).toBe(0);
  });

  it('validates createdAt/cards, prevents overwriting newer local readings or tombstones, and counts imported/skipped/failed in importLocalData (defect f)', async () => {
    const ls = createMemoryStorage();
    const realIdb = new IDBFactory();
    vi.stubGlobal('window', {
      localStorage: ls,
      indexedDB: realIdb,
    });

    // Existing local state:
    // - r-newer at revision 3
    // - r-deleted soft-deleted at revision 2
    // - r-older at revision 1
    await upsertReading(
      makeReading('r-newer', '2026-11-01T10:00:00.000Z', {
        revision: 3,
        updatedAt: '2026-11-05T10:00:00.000Z',
        note: 'keep local rev 3',
      }),
      false
    );
    const toDelete = makeReading('r-deleted', '2026-11-02T10:00:00.000Z', { revision: 1 });
    await upsertReading(toDelete, false);
    await softDeleteReading(toDelete, false);
    await upsertReading(
      makeReading('r-older', '2026-11-03T10:00:00.000Z', {
        revision: 1,
        updatedAt: '2026-11-03T10:00:00.000Z',
        note: 'stale local rev 1',
      }),
      false
    );

    const backupPayload = JSON.stringify({
      app: 'ARCANA',
      schemaVersion: 2,
      readings: [
        // Stale import (rev 1 < local rev 3) -> skippedCount
        makeReading('r-newer', '2026-11-01T10:00:00.000Z', {
          revision: 1,
          updatedAt: '2026-11-01T10:00:00.000Z',
          note: 'old import overwrite attempt',
        }),
        // Stale non-deleted import for locally tombstoned record (rev 1 < local tombstone rev 2) -> skippedCount
        makeReading('r-deleted', '2026-11-02T10:00:00.000Z', {
          revision: 1,
          note: 'resurrection attempt',
        }),
        // Newer import (rev 5 > local rev 1) -> importedCount
        makeReading('r-older', '2026-11-03T10:00:00.000Z', {
          revision: 5,
          updatedAt: '2026-11-06T10:00:00.000Z',
          note: 'updated from backup rev 5',
        }),
        // Brand-new valid reading -> importedCount
        makeReading('r-fresh', '2026-11-04T10:00:00.000Z'),
        // Invalid createdAt -> failedCount
        makeReading('r-bad-date', 'not-a-valid-date'),
        // Empty createdAt -> failedCount
        makeReading('r-empty-date', ''),
        // Empty cards array -> failedCount
        { ...makeReading('r-empty-cards'), cards: [] },
      ],
    });

    const firstResult = await importLocalData(backupPayload);
    expect(firstResult).toMatchObject({
      readingsCount: 2,
      importedCount: 2,
      skippedCount: 2,
      failedCount: 3,
    });

    const stored = await loadReadings();
    expect(stored.map((r) => r.id)).toEqual(['r-fresh', 'r-older', 'r-newer']);
    expect(stored.find((r) => r.id === 'r-newer')?.note).toBe('keep local rev 3');
    expect(stored.find((r) => r.id === 'r-older')?.note).toBe('updated from backup rev 5');
    expect(stored.find((r) => r.id === 'r-deleted')).toBeUndefined();

    // Re-importing the same valid subset skips duplicates instead of rewriting
    const secondPayload = JSON.stringify({
      app: 'ARCANA',
      schemaVersion: 2,
      readings: [makeReading('r-fresh', '2026-11-04T10:00:00.000Z')],
    });
    const secondResult = await importLocalData(secondPayload);
    expect(secondResult).toMatchObject({
      readingsCount: 0,
      importedCount: 0,
      skippedCount: 1,
      failedCount: 0,
    });
  });

  it('normalizes legacy settings cleanly without losing base system invariants', () => {
    const migrated = normalizeInterpretationSettings({
      preferredTradition: 'thoth',
    });
    expect(migrated.baseInterpretationSystem).toBe('arcana_editorial');
    expect(migrated.enabledAdditionalTraditions).toEqual(['thoth']);
    expect(migrated.standaloneTraditionId).toBe('thoth');

    const toggled = toggleAdditionalTraditionSetting(migrated, 'jungian_lens');
    expect(toggled.baseInterpretationSystem).toBe('arcana_editorial');
    expect(toggled.enabledAdditionalTraditions).toEqual(['thoth', 'jungian_lens']);
  });

  it('(a) returns unmigrated readings with console.warn when migrateLegacyReadings rejects in loadReadings (IDB and fallback)', async () => {
    const cardsV4Module = await import('../data/knowledge/cardsV4');
    const migrateSpy = vi
      .spyOn(cardsV4Module, 'migrateLegacyReadings')
      .mockRejectedValue(new Error('Chunk load failed'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const legacyReading = makeReading('legacy-idb-1', '2026-12-01T10:00:00.000Z', {
      cards: [
        {
          positionId: 'pos-1',
          positionKey: 'general',
          positionName: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          positionDescription: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          cardId: 'major-0',
          cardName: { ru: 'Шут', uk: 'Блазень', en: 'The Fool' },
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: { ru: 'Текст', uk: 'Текст', en: 'Text' },
        },
      ],
    });

    // 1. IndexedDB path
    const mock = createMockIndexedDB({ initialReadings: [legacyReading] });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    const idbLoaded = await loadReadings();
    expect(idbLoaded).toHaveLength(1);
    expect(idbLoaded[0].id).toBe('legacy-idb-1');
    expect(idbLoaded[0].cards[0].cardId).toBe('major-0');
    expect(migrateSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalled();

    // 2. localStorage fallback path (no IndexedDB)
    closeDatabaseConnection();
    const ls = createMemoryStorage();
    ls.setItem(FALLBACK_KEY, JSON.stringify({ readings: [legacyReading], syncQueue: [] }));
    vi.stubGlobal('window', { localStorage: ls });

    const fbLoaded = await loadReadings();
    expect(fbLoaded).toHaveLength(1);
    expect(fbLoaded[0].id).toBe('legacy-idb-1');
    expect(migrateSpy).toHaveBeenCalledTimes(2);
  });

  it('(b) still exports unmigrated readings in exportAllLocalData when migrateLegacyReadings rejects', async () => {
    const cardsV4Module = await import('../data/knowledge/cardsV4');
    vi.spyOn(cardsV4Module, 'migrateLegacyReadings').mockRejectedValue(
      new Error('Failed to fetch dynamic knowledge chunk')
    );

    const legacyReading = makeReading('legacy-export-1', '2026-12-02T10:00:00.000Z', {
      cards: [
        {
          positionId: 'pos-1',
          positionKey: 'general',
          positionName: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          positionDescription: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          cardId: 'wands-ace',
          cardName: { ru: 'Туз Жезлов', uk: 'Туз Жезлів', en: 'Ace of Wands' },
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: { ru: 'Импульс', uk: 'Імпульс', en: 'Spark' },
        },
      ],
    });

    const mock = createMockIndexedDB({ initialReadings: [legacyReading] });
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    const exportedJson = await exportAllLocalData();
    const parsed = JSON.parse(exportedJson) as { readings: ReadingRecord[] };
    expect(parsed.readings).toHaveLength(1);
    expect(parsed.readings[0].id).toBe('legacy-export-1');
    expect(parsed.readings[0].cards[0].cardId).toBe('wands-ace');
  });

  it('(c) counts failedCount per record without aborting importLocalData when migration rejects', async () => {
    const cardsV4Module = await import('../data/knowledge/cardsV4');
    const migrateSpy = vi
      .spyOn(cardsV4Module, 'migrateLegacyReadings')
      .mockRejectedValueOnce(new Error('Chunk import failure for legacy item'));

    const mock = createMockIndexedDB();
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      indexedDB: mock.indexedDB,
    });

    const legacyImportItem = makeReading('import-legacy-fail', '2026-12-03T10:00:00.000Z', {
      cards: [
        {
          positionId: 'pos-1',
          positionKey: 'general',
          positionName: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          positionDescription: { ru: 'Фокус', uk: 'Фокус', en: 'Focus' },
          cardId: 'major-1',
          cardName: { ru: 'Маг', uk: 'Маг', en: 'The Magician' },
          orientation: 'upright',
          revealOrder: 1,
          interpretationSnapshot: { ru: 'Воля', uk: 'Воля', en: 'Will' },
        },
      ],
    });
    const canonicalImportItem = makeReading('import-canonical-ok', '2026-12-04T10:00:00.000Z');

    const result = await importLocalData(
      JSON.stringify({
        app: 'ARCANA',
        schemaVersion: 2,
        readings: [legacyImportItem, canonicalImportItem],
      })
    );

    expect(migrateSpy).toHaveBeenCalledTimes(1);
    expect(result.failedCount).toBe(1);
    expect(result.importedCount).toBe(1);
    const stored = await loadReadings();
    expect(stored.map((r) => r.id)).toEqual(['import-canonical-ok']);
  });
});
