import { migrateLegacyReadings } from '../data/knowledge/cardsV4';
import type { ReadingRecord, SyncOperation, UserSettings } from '../domain/types';

const DB_NAME = 'arcana_local_db';
const DB_VERSION = 1;
const STORE_READINGS = 'readings';
const STORE_SETTINGS = 'settings';
const STORE_SYNC_QUEUE = 'sync_queue';
const FALLBACK_STORAGE_KEY = 'arcana_fallback_state_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  locale: 'ru',
  displayName: '',
  birthMonth: 5,
  birthDay: 15,
  feb29Policy: 'march-1',
  allowReversedCards: true,
  preferredTradition: 'arcana_editorial',
  soundEnabled: false,
  syncEnabled: false,
};

interface FallbackState {
  readings: ReadingRecord[];
  settings: UserSettings;
  syncQueue: SyncOperation[];
}

function readFallback(): FallbackState {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
    const parsed = JSON.parse(raw) as Partial<FallbackState>;
    return {
      readings: Array.isArray(parsed.readings) ? parsed.readings : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
    };
  } catch {
    return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
  }
}

function writeFallback(state: FallbackState): void {
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_READINGS)) {
          db.createObjectStore(STORE_READINGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
          db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSettings(): Promise<UserSettings> {
  const db = await openDatabase();
  if (!db) return readFallback().settings;

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const store = tx.objectStore(STORE_SETTINGS);
    const req = store.get('user_settings');
    req.onsuccess = () => {
      const value = req.result?.value as UserSettings | undefined;
      resolve(value ? { ...DEFAULT_SETTINGS, ...value } : DEFAULT_SETTINGS);
    };
    req.onerror = () => resolve(readFallback().settings);
  });
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    const state = readFallback();
    writeFallback({ ...state, settings });
    return;
  }

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    tx.objectStore(STORE_SETTINGS).put({ key: 'user_settings', value: settings });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadReadings(): Promise<ReadingRecord[]> {
  const db = await openDatabase();
  if (!db) {
    const raw = readFallback()
      .readings.filter((r) => !r.deletedAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return migrateLegacyReadings(raw).migrated;
  }

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_READINGS, 'readonly');
    const req = tx.objectStore(STORE_READINGS).getAll();
    req.onsuccess = () => {
      const list = (req.result as ReadingRecord[])
        .filter((r) => !r.deletedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(migrateLegacyReadings(list).migrated);
    };
    req.onerror = () => resolve([]);
  });
}

export async function upsertReading(
  reading: ReadingRecord,
  enqueueSync: boolean
): Promise<void> {
  const db = await openDatabase();
  const syncOp: SyncOperation | null = enqueueSync
    ? {
        id: crypto.randomUUID(),
        entityType: 'reading',
        entityId: reading.id,
        operation: reading.deletedAt ? 'delete' : 'upsert',
        revision: reading.revision,
        status: 'pending',
        attempts: 0,
        createdAt: new Date().toISOString(),
      }
    : null;

  if (!db) {
    const state = readFallback();
    const others = state.readings.filter((r) => r.id !== reading.id);
    const nextQueue = syncOp ? [...state.syncQueue, syncOp] : state.syncQueue;
    writeFallback({ ...state, readings: [reading, ...others], syncQueue: nextQueue });
    return;
  }

  await new Promise<void>((resolve) => {
    const stores = syncOp ? [STORE_READINGS, STORE_SYNC_QUEUE] : [STORE_READINGS];
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore(STORE_READINGS).put(reading);
    if (syncOp) {
      tx.objectStore(STORE_SYNC_QUEUE).put(syncOp);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function softDeleteReading(
  reading: ReadingRecord,
  enqueueSync: boolean
): Promise<void> {
  const tombstone: ReadingRecord = {
    ...reading,
    deletedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    revision: reading.revision + 1,
    syncStatus: enqueueSync ? 'pending' : 'local-only',
  };
  await upsertReading(tombstone, enqueueSync);
}

export async function loadSyncQueueCount(): Promise<number> {
  const db = await openDatabase();
  if (!db) {
    return readFallback().syncQueue.filter((op) => op.status !== 'synced').length;
  }

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
    const req = tx.objectStore(STORE_SYNC_QUEUE).getAll();
    req.onsuccess = () => {
      const ops = (req.result as SyncOperation[]) || [];
      resolve(ops.filter((op) => op.status !== 'synced').length);
    };
    req.onerror = () => resolve(0);
  });
}

export async function exportAllLocalData(): Promise<string> {
  const [readings, settings] = await Promise.all([loadReadings(), loadSettings()]);
  const payload = {
    app: 'ARCANA',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings,
    readings,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importLocalData(jsonText: string): Promise<{
  readingsCount: number;
  settings?: UserSettings;
}> {
  const parsed = JSON.parse(jsonText) as {
    app?: string;
    readings?: ReadingRecord[];
    settings?: Partial<UserSettings>;
  };

  if (!parsed || parsed.app !== 'ARCANA' || !Array.isArray(parsed.readings)) {
    throw new Error('Invalid ARCANA export format');
  }

  const { migrated } = migrateLegacyReadings(parsed.readings);

  for (const reading of migrated) {
    if (reading && typeof reading.id === 'string' && Array.isArray(reading.cards)) {
      await upsertReading(
        {
          ...reading,
          syncStatus: 'local-only',
        },
        false
      );
    }
  }

  let nextSettings: UserSettings | undefined;
  if (parsed.settings) {
    const current = await loadSettings();
    nextSettings = { ...current, ...parsed.settings };
    await saveSettings(nextSettings);
  }

  return { readingsCount: migrated.length, settings: nextSettings };
}

export async function wipeAllLocalData(): Promise<void> {
  try {
    window.localStorage.removeItem(FALLBACK_STORAGE_KEY);
  } catch {
    // ignore
  }

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    const tx = db.transaction([STORE_READINGS, STORE_SETTINGS, STORE_SYNC_QUEUE], 'readwrite');
    tx.objectStore(STORE_READINGS).clear();
    tx.objectStore(STORE_SETTINGS).clear();
    tx.objectStore(STORE_SYNC_QUEUE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function requestPersistentStorage(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return 'unsupported';
  }
  try {
    const granted = await navigator.storage.persist();
    return granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}
