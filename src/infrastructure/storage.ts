import { migrateLegacyReadings } from '../data/knowledge/cardsV4';
import type {
  InterpretationConfigSnapshot,
  ReadingRecord,
  SyncOperation,
  UserSettings,
} from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationDisplayMode,
} from '../domain/types/knowledge';

const DB_NAME = 'arcana_local_db';
const DB_VERSION = 1;
const STORE_READINGS = 'readings';
const STORE_SETTINGS = 'settings';
const STORE_SYNC_QUEUE = 'sync_queue';
const FALLBACK_STORAGE_KEY = 'arcana_fallback_state_v1';

const BASE_SYSTEMS = new Set<BaseInterpretationSystem>(['arcana_editorial', 'rws']);
const ADDITIONAL_TRADITIONS = new Set<AdditionalTraditionId>([
  'golden_dawn',
  'marseille',
  'thoth',
  'etteilla',
  'french_occult',
  'jungian_lens',
]);
const DISPLAY_MODES = new Set<InterpretationDisplayMode>([
  'primary',
  'comparison',
  'additional_only',
]);

export const DEFAULT_SETTINGS: UserSettings = {
  locale: 'ru',
  displayName: '',
  birthMonth: 5,
  birthDay: 15,
  feb29Policy: 'march-1',
  allowReversedCards: true,
  baseInterpretationSystem: 'arcana_editorial',
  enabledAdditionalTraditions: [],
  interpretationDisplayMode: 'primary',
  standaloneTraditionId: undefined,
  preferredTradition: 'arcana_editorial',
  soundEnabled: false,
  syncEnabled: false,
};

export function normalizeInterpretationSettings(
  raw?: Partial<UserSettings> | null
): UserSettings {
  const merged = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };

  const hasExplicitBase =
    raw?.baseInterpretationSystem !== undefined &&
    BASE_SYSTEMS.has(raw.baseInterpretationSystem as BaseInterpretationSystem);

  const legacyPreferred = raw?.preferredTradition;

  let baseSystem: BaseInterpretationSystem = hasExplicitBase
    ? (raw!.baseInterpretationSystem as BaseInterpretationSystem)
    : legacyPreferred === 'rws'
      ? 'rws'
      : 'arcana_editorial';

  const rawAdditional = Array.isArray(raw?.enabledAdditionalTraditions)
    ? raw.enabledAdditionalTraditions.filter((id): id is AdditionalTraditionId =>
        ADDITIONAL_TRADITIONS.has(id as AdditionalTraditionId)
      )
    : [];

  const dedupedAdditional: AdditionalTraditionId[] = Array.from(new Set(rawAdditional));

  // Lossless legacy migration: if preferredTradition was one of the 6 additional traditions
  // and enabledAdditionalTraditions wasn't explicitly set yet, keep base = arcana_editorial
  // and retain the former tradition inside enabledAdditionalTraditions + standaloneTraditionId.
  let standaloneTraditionId: AdditionalTraditionId | undefined =
    raw?.standaloneTraditionId &&
    ADDITIONAL_TRADITIONS.has(raw.standaloneTraditionId as AdditionalTraditionId)
      ? (raw.standaloneTraditionId as AdditionalTraditionId)
      : undefined;

  if (
    !hasExplicitBase &&
    raw?.enabledAdditionalTraditions === undefined &&
    legacyPreferred &&
    ADDITIONAL_TRADITIONS.has(legacyPreferred as AdditionalTraditionId)
  ) {
    const legacyAdditional = legacyPreferred as AdditionalTraditionId;
    baseSystem = 'arcana_editorial';
    if (!dedupedAdditional.includes(legacyAdditional)) {
      dedupedAdditional.push(legacyAdditional);
    }
    if (!standaloneTraditionId) {
      standaloneTraditionId = legacyAdditional;
    }
  }

  let displayMode: InterpretationDisplayMode =
    raw?.interpretationDisplayMode &&
    DISPLAY_MODES.has(raw.interpretationDisplayMode as InterpretationDisplayMode)
      ? (raw.interpretationDisplayMode as InterpretationDisplayMode)
      : 'primary';

  // Ensure standaloneTraditionId never points to a disabled tradition
  if (standaloneTraditionId && !dedupedAdditional.includes(standaloneTraditionId)) {
    standaloneTraditionId = dedupedAdditional[0];
    if (!standaloneTraditionId && displayMode === 'additional_only') {
      displayMode = 'primary';
    }
  }

  return {
    ...merged,
    baseInterpretationSystem: baseSystem,
    enabledAdditionalTraditions: dedupedAdditional,
    interpretationDisplayMode: displayMode,
    standaloneTraditionId,
    preferredTradition: baseSystem,
  };
}

export function toggleAdditionalTraditionSetting(
  settings: UserSettings,
  tradId: AdditionalTraditionId
): UserSettings {
  const exists = settings.enabledAdditionalTraditions.includes(tradId);
  const nextAdditional = exists
    ? settings.enabledAdditionalTraditions.filter((id) => id !== tradId)
    : [...settings.enabledAdditionalTraditions, tradId];

  let nextStandalone = settings.standaloneTraditionId;
  if (exists) {
    if (nextStandalone === tradId || (nextStandalone && !nextAdditional.includes(nextStandalone))) {
      nextStandalone = nextAdditional[0];
    }
  } else if (!nextStandalone || !nextAdditional.includes(nextStandalone)) {
    nextStandalone = tradId;
  }

  const nextMode: InterpretationDisplayMode =
    settings.interpretationDisplayMode === 'additional_only' && !nextStandalone
      ? 'primary'
      : settings.interpretationDisplayMode;

  // Toggling an additional tradition MUST NOT alter baseInterpretationSystem
  return {
    ...settings,
    enabledAdditionalTraditions: nextAdditional,
    standaloneTraditionId: nextStandalone,
    interpretationDisplayMode: nextMode,
  };
}

export function selectStandaloneTraditionSetting(
  settings: UserSettings,
  tradId: AdditionalTraditionId | undefined
): UserSettings {
  if (!tradId) {
    return {
      ...settings,
      standaloneTraditionId: undefined,
    };
  }
  const nextAdditional = settings.enabledAdditionalTraditions.includes(tradId)
    ? settings.enabledAdditionalTraditions
    : [...settings.enabledAdditionalTraditions, tradId];
  return {
    ...settings,
    enabledAdditionalTraditions: nextAdditional,
    standaloneTraditionId: tradId,
  };
}

export function extractInterpretationConfig(
  settings: UserSettings
): InterpretationConfigSnapshot {
  return {
    baseInterpretationSystem: settings.baseInterpretationSystem,
    enabledAdditionalTraditions: [...settings.enabledAdditionalTraditions],
    interpretationDisplayMode: settings.interpretationDisplayMode,
    standaloneTraditionId: settings.standaloneTraditionId,
  };
}

export type StorageErrorCode =
  | 'quota_exceeded'
  | 'fallback_write_failed'
  | 'idb_transaction_failed'
  | 'idb_transaction_aborted'
  | 'idb_open_blocked'
  | 'unavailable';

export class StorageError extends Error {
  readonly code: StorageErrorCode;
  readonly cause?: unknown;

  constructor(code: StorageErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.cause = cause;
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { name?: unknown; code?: unknown };
  return (
    record.name === 'QuotaExceededError' ||
    record.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    record.code === 22 ||
    record.code === 1014
  );
}

function isValidStoredReading(item: unknown): item is ReadingRecord {
  if (!item || typeof item !== 'object') return false;
  const rec = item as { id?: unknown; cards?: unknown };
  return typeof rec.id === 'string' && rec.id.length > 0 && Array.isArray(rec.cards);
}

function createIdbTransactionError(
  eventType: 'error' | 'abort',
  txError: unknown
): StorageError {
  if (isQuotaError(txError)) {
    return new StorageError(
      'quota_exceeded',
      'Local storage quota exceeded during IndexedDB transaction.',
      txError
    );
  }
  if (eventType === 'abort') {
    return new StorageError(
      'idb_transaction_aborted',
      'IndexedDB transaction was aborted.',
      txError
    );
  }
  return new StorageError(
    'idb_transaction_failed',
    'IndexedDB transaction failed.',
    txError
  );
}

interface FallbackState {
  readings: ReadingRecord[];
  settings: UserSettings;
  syncQueue: SyncOperation[];
}

function readFallback(): FallbackState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
  }
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
    const parsed = JSON.parse(raw) as Partial<FallbackState>;
    if (!parsed || typeof parsed !== 'object') {
      return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
    }
    return {
      readings: Array.isArray(parsed.readings)
        ? parsed.readings.filter(isValidStoredReading)
        : [],
      settings: normalizeInterpretationSettings(parsed.settings),
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
    };
  } catch (err) {
    console.warn('[arcana/storage] Failed to parse fallback state from localStorage:', err);
    return { readings: [], settings: DEFAULT_SETTINGS, syncQueue: [] };
  }
}

function writeFallback(state: FallbackState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new StorageError('unavailable', 'localStorage fallback is unavailable in this environment.');
  }
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageError(
        'quota_exceeded',
        'Local storage quota exceeded while saving fallback state.',
        err
      );
    }
    throw new StorageError(
      'fallback_write_failed',
      'Failed to persist fallback state to localStorage.',
      err
    );
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      resolve(db);
    };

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
      req.onblocked = () => {
        console.warn(
          '[arcana/storage] IndexedDB open blocked by another connection; using localStorage fallback.'
        );
        finish(null);
      };
      req.onsuccess = () => {
        const db = req.result;
        if (db && typeof db === 'object') {
          db.onversionchange = () => {
            try {
              db.close();
            } catch {
              // ignore close error during version change
            }
          };
        }
        finish(db);
      };
      req.onerror = () => {
        console.warn(
          '[arcana/storage] IndexedDB open failed; using localStorage fallback:',
          req.error
        );
        finish(null);
      };
    } catch (err) {
      console.warn(
        '[arcana/storage] IndexedDB open threw synchronously; using localStorage fallback:',
        err
      );
      finish(null);
    }
  });
}

function loadSettingsFromFallback(): UserSettings {
  return readFallback().settings;
}

function loadReadingsFromFallback(): ReadingRecord[] {
  const raw = readFallback()
    .readings.filter((r) => !r.deletedAt)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return migrateLegacyReadings(raw).migrated;
}

function loadSyncQueueCountFromFallback(): number {
  return readFallback().syncQueue.filter((op) => op.status !== 'synced').length;
}

export async function loadSettings(): Promise<UserSettings> {
  const db = await openDatabase();
  if (!db) return loadSettingsFromFallback();

  return new Promise((resolve) => {
    let settled = false;
    const resolveFallback = (reason: unknown) => {
      if (settled) return;
      settled = true;
      console.warn('[arcana/storage] Failed to read settings from IndexedDB, using fallback:', reason);
      resolve(loadSettingsFromFallback());
    };

    try {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const store = tx.objectStore(STORE_SETTINGS);
      const req = store.get('user_settings');
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        const value = req.result?.value as Partial<UserSettings> | undefined;
        resolve(normalizeInterpretationSettings(value));
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      resolveFallback(err);
    }
  });
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const normalized = normalizeInterpretationSettings(settings);
  const db = await openDatabase();
  if (!db) {
    const state = readFallback();
    writeFallback({ ...state, settings: normalized });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const succeed = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const fail = (err: StorageError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    try {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      const req = tx.objectStore(STORE_SETTINGS).put({ key: 'user_settings', value: normalized });
      req.onerror = () => fail(createIdbTransactionError('error', req.error ?? tx.error));
      tx.oncomplete = succeed;
      tx.onerror = () => fail(createIdbTransactionError('error', tx.error ?? req.error));
      tx.onabort = () => fail(createIdbTransactionError('abort', tx.error));
    } catch (err) {
      fail(createIdbTransactionError('error', err));
    }
  });
}

export async function loadReadings(): Promise<ReadingRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return loadReadingsFromFallback();
  }

  return new Promise((resolve) => {
    let settled = false;
    const resolveFallback = (reason: unknown) => {
      if (settled) return;
      settled = true;
      console.warn('[arcana/storage] Failed to read readings from IndexedDB, using fallback:', reason);
      resolve(loadReadingsFromFallback());
    };

    try {
      const tx = db.transaction(STORE_READINGS, 'readonly');
      const req = tx.objectStore(STORE_READINGS).getAll();
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        const rawList = Array.isArray(req.result) ? req.result : [];
        const list = rawList
          .filter(isValidStoredReading)
          .filter((r) => !r.deletedAt)
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
        resolve(migrateLegacyReadings(list).migrated);
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      resolveFallback(err);
    }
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

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const succeed = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const fail = (err: StorageError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    try {
      const stores = syncOp ? [STORE_READINGS, STORE_SYNC_QUEUE] : [STORE_READINGS];
      const tx = db.transaction(stores, 'readwrite');
      const readingReq = tx.objectStore(STORE_READINGS).put(reading);
      readingReq.onerror = () =>
        fail(createIdbTransactionError('error', readingReq.error ?? tx.error));
      if (syncOp) {
        const queueReq = tx.objectStore(STORE_SYNC_QUEUE).put(syncOp);
        queueReq.onerror = () =>
          fail(createIdbTransactionError('error', queueReq.error ?? tx.error));
      }
      tx.oncomplete = succeed;
      tx.onerror = () => fail(createIdbTransactionError('error', tx.error));
      tx.onabort = () => fail(createIdbTransactionError('abort', tx.error));
    } catch (err) {
      fail(createIdbTransactionError('error', err));
    }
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
    return loadSyncQueueCountFromFallback();
  }

  return new Promise((resolve) => {
    let settled = false;
    const resolveFallback = (reason: unknown) => {
      if (settled) return;
      settled = true;
      console.warn(
        '[arcana/storage] Failed to read sync queue from IndexedDB, using fallback:',
        reason
      );
      resolve(loadSyncQueueCountFromFallback());
    };

    try {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_SYNC_QUEUE).getAll();
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        const ops = (Array.isArray(req.result) ? req.result : []) as SyncOperation[];
        resolve(ops.filter((op) => op && op.status !== 'synced').length);
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      resolveFallback(err);
    }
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
  let importedCount = 0;

  for (const reading of migrated) {
    if (isValidStoredReading(reading)) {
      await upsertReading(
        {
          ...reading,
          syncStatus: 'local-only',
        },
        false
      );
      importedCount += 1;
    }
  }

  let nextSettings: UserSettings | undefined;
  if (parsed.settings) {
    const current = await loadSettings();
    nextSettings = normalizeInterpretationSettings({ ...current, ...parsed.settings });
    await saveSettings(nextSettings);
  }

  return { readingsCount: importedCount, settings: nextSettings };
}

export async function wipeAllLocalData(): Promise<void> {
  let fallbackError: unknown = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(FALLBACK_STORAGE_KEY);
    } catch (err) {
      fallbackError = err;
    }
  }

  const db = await openDatabase();
  if (!db) {
    if (fallbackError) {
      throw new StorageError(
        'fallback_write_failed',
        'Failed to clear localStorage fallback state.',
        fallbackError
      );
    }
    return;
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const succeed = () => {
      if (settled) return;
      settled = true;
      if (fallbackError) {
        reject(
          new StorageError(
            'fallback_write_failed',
            'IndexedDB cleared, but clearing localStorage fallback failed.',
            fallbackError
          )
        );
        return;
      }
      resolve();
    };
    const fail = (err: StorageError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    try {
      const tx = db.transaction([STORE_READINGS, STORE_SETTINGS, STORE_SYNC_QUEUE], 'readwrite');
      tx.objectStore(STORE_READINGS).clear();
      tx.objectStore(STORE_SETTINGS).clear();
      tx.objectStore(STORE_SYNC_QUEUE).clear();
      tx.oncomplete = succeed;
      tx.onerror = () => fail(createIdbTransactionError('error', tx.error));
      tx.onabort = () => fail(createIdbTransactionError('abort', tx.error));
    } catch (err) {
      fail(createIdbTransactionError('error', err));
    }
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
