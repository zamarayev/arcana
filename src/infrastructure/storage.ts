import { needsLegacyReadingMigration } from '../data/knowledge/legacyCardIdMap';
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
  InterpretationSystemMode,
} from '../domain/types/knowledge';
import {
  resolveShowAdditionalTraditions,
  sanitizeInterpretationConfig,
  sanitizeUserSettings,
  type AdditionalTraditionsVisibilityOptions,
} from '../domain/interpretationVisibility';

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
const SYSTEM_MODES = new Set<InterpretationSystemMode>(['arcana', 'rws', 'comparison']);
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
  interpretationSystemMode: 'arcana',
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

  const requestedSystemMode = raw?.interpretationSystemMode && SYSTEM_MODES.has(raw.interpretationSystemMode)
    ? raw.interpretationSystemMode : undefined;
  let baseSystem: BaseInterpretationSystem = requestedSystemMode === 'rws'
    ? 'rws'
    : requestedSystemMode === 'arcana' || requestedSystemMode === 'comparison'
      ? 'arcana_editorial'
      : hasExplicitBase
        ? (raw!.baseInterpretationSystem as BaseInterpretationSystem)
        : legacyPreferred === 'rws' ? 'rws' : 'arcana_editorial';
  const interpretationSystemMode: InterpretationSystemMode = requestedSystemMode ??
    (baseSystem === 'rws' ? 'rws' : 'arcana');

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
    interpretationSystemMode,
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
  settings: UserSettings,
  options?: AdditionalTraditionsVisibilityOptions
): InterpretationConfigSnapshot {
  return sanitizeInterpretationConfig(
    {
      interpretationSystemMode: settings.interpretationSystemMode,
      baseInterpretationSystem: settings.baseInterpretationSystem,
      enabledAdditionalTraditions: [...settings.enabledAdditionalTraditions],
      interpretationDisplayMode: settings.interpretationDisplayMode,
      standaloneTraditionId: settings.standaloneTraditionId,
    },
    options
  );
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

function isValidReadingTimestamp(value: unknown): boolean {
  if (typeof value !== 'string' || value.trim().length === 0) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms);
}

function isValidStoredReading(item: unknown): item is ReadingRecord {
  if (!item || typeof item !== 'object') return false;
  const rec = item as { id?: unknown; cards?: unknown; createdAt?: unknown };
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    Array.isArray(rec.cards) &&
    isValidReadingTimestamp(rec.createdAt)
  );
}

function isValidImportReading(item: unknown): item is ReadingRecord {
  if (!isValidStoredReading(item)) return false;
  if (item.cards.length === 0) return false;
  return item.cards.every(
    (card) =>
      Boolean(card) &&
      typeof card === 'object' &&
      typeof (card as { cardId?: unknown }).cardId === 'string' &&
      (card as { cardId: string }).cardId.length > 0
  );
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
  settings?: UserSettings;
  settingsUpdatedAt?: string;
  hasExplicitSettings?: boolean;
  syncQueue: SyncOperation[];
}

interface SettingsStoreRecord {
  key: 'user_settings';
  value: UserSettings;
  updatedAt?: string;
}

let activeDb: IDBDatabase | null = null;
let activeIndexedDbFactory: IDBFactory | null = null;
let pendingOpenPromise: Promise<IDBDatabase | null> | null = null;
let pendingOpenFactory: IDBFactory | null = null;
let pendingReconcilePromise: Promise<boolean> | null = null;

function normalizeSyncOp(item: unknown): SyncOperation | null {
  if (!item || typeof item !== 'object') return null;
  const op = item as Partial<SyncOperation>;
  if (typeof op.id !== 'string' || op.id.length === 0) return null;
  return op as SyncOperation;
}

export function closeDatabaseConnection(): void {
  pendingOpenPromise = null;
  pendingOpenFactory = null;
  pendingReconcilePromise = null;
  activeIndexedDbFactory = null;
  if (activeDb) {
    const closing = activeDb;
    activeDb = null;
    try {
      closing.close();
    } catch {
      // ignore close error
    }
  }
}

function hasRawFallbackEntry(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    return window.localStorage.getItem(FALLBACK_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function readFallback(): FallbackState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { readings: [], syncQueue: [] };
  }
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return { readings: [], syncQueue: [] };
    const parsed = JSON.parse(raw) as Partial<FallbackState> & { settings?: Partial<UserSettings> };
    if (!parsed || typeof parsed !== 'object') {
      return { readings: [], syncQueue: [] };
    }
    const hasExplicitSettings =
      parsed.settings !== undefined &&
      parsed.settings !== null &&
      typeof parsed.settings === 'object';
    return {
      readings: Array.isArray(parsed.readings)
        ? parsed.readings.filter(isValidStoredReading)
        : [],
      settings: hasExplicitSettings
        ? normalizeInterpretationSettings(parsed.settings)
        : undefined,
      settingsUpdatedAt:
        typeof parsed.settingsUpdatedAt === 'string' ? parsed.settingsUpdatedAt : undefined,
      hasExplicitSettings,
      syncQueue: Array.isArray(parsed.syncQueue)
        ? parsed.syncQueue.map(normalizeSyncOp).filter((op): op is SyncOperation => op !== null)
        : [],
    };
  } catch (err) {
    console.warn('[arcana/storage] Failed to parse fallback state from localStorage:', err);
    return { readings: [], syncQueue: [] };
  }
}

function writeFallback(state: FallbackState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new StorageError('unavailable', 'localStorage fallback is unavailable in this environment.');
  }
  try {
    const payload: Record<string, unknown> = {
      readings: state.readings,
      syncQueue: state.syncQueue,
    };
    if (state.settings !== undefined) {
      payload.settings = state.settings;
      if (state.settingsUpdatedAt) {
        payload.settingsUpdatedAt = state.settingsUpdatedAt;
      }
    }
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(payload));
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

function clearFallbackSafely(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(FALLBACK_STORAGE_KEY);
  } catch {
    // ignore cleanup errors; fallback remains harmless until cleared
  }
}

function combineWriteFailure(idbErr: StorageError, fallbackErr: unknown): StorageError {
  if (fallbackErr instanceof StorageError) {
    if (idbErr.code === 'quota_exceeded' && fallbackErr.code !== 'quota_exceeded') {
      return new StorageError(
        'quota_exceeded',
        `${idbErr.message} Fallback save also failed: ${fallbackErr.message}`,
        fallbackErr
      );
    }
    return fallbackErr;
  }
  return idbErr;
}

function pickNewerReading(existing: ReadingRecord, incoming: ReadingRecord): ReadingRecord {
  const revA =
    typeof existing.revision === 'number' && Number.isFinite(existing.revision)
      ? existing.revision
      : 0;
  const revB =
    typeof incoming.revision === 'number' && Number.isFinite(incoming.revision)
      ? incoming.revision
      : 0;
  if (revB !== revA) {
    return revB > revA ? incoming : existing;
  }
  const updA = isValidReadingTimestamp(existing.updatedAt) ? Date.parse(existing.updatedAt) : -1;
  const updB = isValidReadingTimestamp(incoming.updatedAt) ? Date.parse(incoming.updatedAt) : -1;
  if (updB !== updA) {
    return updB > updA ? incoming : existing;
  }
  if (Boolean(incoming.deletedAt) !== Boolean(existing.deletedAt)) {
    return incoming.deletedAt ? incoming : existing;
  }
  return incoming;
}

function mergeReadingLists(primary: ReadingRecord[], secondary: ReadingRecord[]): ReadingRecord[] {
  const byId = new Map<string, ReadingRecord>();
  for (const r of primary) {
    if (isValidStoredReading(r)) {
      byId.set(r.id, r);
    }
  }
  for (const r of secondary) {
    if (!isValidStoredReading(r)) continue;
    const prev = byId.get(r.id);
    byId.set(r.id, prev ? pickNewerReading(prev, r) : r);
  }
  return Array.from(byId.values());
}

function mergeSyncQueues(primary: SyncOperation[], secondary: SyncOperation[]): SyncOperation[] {
  const byId = new Map<string, SyncOperation>();
  for (const op of primary) {
    byId.set(op.id, op);
  }
  for (const op of secondary) {
    const prev = byId.get(op.id);
    if (!prev || (op.status === 'synced' && prev.status !== 'synced')) {
      byId.set(op.id, op);
    }
  }
  return Array.from(byId.values());
}

function shouldPreferFallbackSettings(
  idbRecord: SettingsStoreRecord | undefined,
  fallback: FallbackState
): boolean {
  if (!fallback.hasExplicitSettings || !fallback.settings) return false;
  if (!idbRecord) return true;
  if (fallback.settingsUpdatedAt) {
    if (!idbRecord.updatedAt) return true;
    const fbMs = Date.parse(fallback.settingsUpdatedAt);
    const idbMs = Date.parse(idbRecord.updatedAt);
    if (Number.isFinite(fbMs) && Number.isFinite(idbMs)) {
      return fbMs >= idbMs;
    }
    return fallback.settingsUpdatedAt >= idbRecord.updatedAt;
  }
  return false;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    closeDatabaseConnection();
    return Promise.resolve(null);
  }

  const factory = window.indexedDB;

  if (activeDb && activeIndexedDbFactory === factory) {
    return Promise.resolve(activeDb);
  }

  if (activeDb && activeIndexedDbFactory !== factory) {
    closeDatabaseConnection();
  }

  if (pendingOpenPromise && pendingOpenFactory === factory) {
    return pendingOpenPromise;
  }

  pendingOpenFactory = factory;
  const openPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (pendingOpenPromise === openPromise) {
        pendingOpenPromise = null;
        pendingOpenFactory = null;
      }
      resolve(db);
    };

    try {
      const req = factory.open(DB_NAME, DB_VERSION);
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
        try {
          const db = req.result;
          if (!db || typeof db !== 'object') {
            finish(null);
            return;
          }
          if (pendingOpenFactory !== factory) {
            try {
              db.close();
            } catch {
              // ignore stale factory handle close
            }
            finish(null);
            return;
          }
          activeDb = db;
          activeIndexedDbFactory = factory;
          db.onversionchange = () => {
            if (activeDb === db) {
              closeDatabaseConnection();
            } else {
              try {
                db.close();
              } catch {
                // ignore close error during version change
              }
            }
          };
          (db as IDBDatabase & { onclose?: (() => void) | null }).onclose = () => {
            if (activeDb === db) {
              activeDb = null;
              activeIndexedDbFactory = null;
            }
          };
          finish(db);
        } catch (err) {
          console.warn('[arcana/storage] Unexpected error inside IndexedDB open onsuccess:', err);
          finish(null);
        }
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

  pendingOpenPromise = openPromise;
  return openPromise;
}

async function readIdbSnapshot(db: IDBDatabase): Promise<{
  readings: ReadingRecord[];
  settingsRecord: SettingsStoreRecord | undefined;
  syncQueue: SyncOperation[];
} | null> {
  return new Promise((resolve) => {
    let settled = false;
    let remaining = 3;
    let readings: ReadingRecord[] = [];
    let settingsRecord: SettingsStoreRecord | undefined;
    let syncQueue: SyncOperation[] = [];

    const fail = () => {
      if (settled) return;
      settled = true;
      resolve(null);
    };

    const markDone = () => {
      if (settled) return;
      remaining -= 1;
      if (remaining === 0) {
        settled = true;
        resolve({ readings, settingsRecord, syncQueue });
      }
    };

    try {
      const tx = db.transaction([STORE_READINGS, STORE_SETTINGS, STORE_SYNC_QUEUE], 'readonly');
      const rReq = tx.objectStore(STORE_READINGS).getAll();
      const sReq = tx.objectStore(STORE_SETTINGS).get('user_settings');
      const qReq = tx.objectStore(STORE_SYNC_QUEUE).getAll();

      rReq.onsuccess = () => {
        try {
          const raw = Array.isArray(rReq.result) ? rReq.result : [];
          readings = raw.filter(isValidStoredReading);
          markDone();
        } catch {
          fail();
        }
      };
      sReq.onsuccess = () => {
        try {
          settingsRecord = sReq.result as SettingsStoreRecord | undefined;
          markDone();
        } catch {
          fail();
        }
      };
      qReq.onsuccess = () => {
        try {
          const raw = Array.isArray(qReq.result) ? qReq.result : [];
          syncQueue = raw.map(normalizeSyncOp).filter((op): op is SyncOperation => op !== null);
          markDone();
        } catch {
          fail();
        }
      };

      rReq.onerror = fail;
      sReq.onerror = fail;
      qReq.onerror = fail;
      tx.onerror = fail;
      tx.onabort = fail;
    } catch {
      if (activeDb === db) {
        closeDatabaseConnection();
      }
      fail();
    }
  });
}

async function reconcileFallbackToIdb(db: IDBDatabase): Promise<boolean> {
  if (!hasRawFallbackEntry()) return true;
  if (pendingReconcilePromise) {
    return pendingReconcilePromise;
  }

  const run = (async (): Promise<boolean> => {
    const fallback = readFallback();
    const hasPayload =
      fallback.readings.length > 0 ||
      fallback.syncQueue.length > 0 ||
      Boolean(fallback.hasExplicitSettings && fallback.settings);

    if (!hasPayload) {
      clearFallbackSafely();
      return true;
    }

    const idbSnap = await readIdbSnapshot(db);
    if (!idbSnap) {
      return false;
    }

    const idbReadingsById = new Map(idbSnap.readings.map((r) => [r.id, r]));
    const readingsToPut: ReadingRecord[] = [];
    for (const fbReading of fallback.readings) {
      const existing = idbReadingsById.get(fbReading.id);
      if (!existing) {
        readingsToPut.push(fbReading);
      } else {
        const winner = pickNewerReading(fbReading, existing);
        if (winner !== existing) {
          readingsToPut.push(winner);
        }
      }
    }

    const idbQueueById = new Map(idbSnap.syncQueue.map((op) => [op.id, op]));
    const queueToPut: SyncOperation[] = [];
    for (const fbOp of fallback.syncQueue) {
      const existing = idbQueueById.get(fbOp.id);
      if (!existing || (fbOp.status === 'synced' && existing.status !== 'synced')) {
        queueToPut.push(fbOp);
      }
    }

    const writeSettings = shouldPreferFallbackSettings(idbSnap.settingsRecord, fallback);
    if (readingsToPut.length === 0 && queueToPut.length === 0 && !writeSettings) {
      clearFallbackSafely();
      return true;
    }

    const committed = await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      try {
        const stores: string[] = [];
        if (readingsToPut.length > 0) stores.push(STORE_READINGS);
        if (queueToPut.length > 0) stores.push(STORE_SYNC_QUEUE);
        if (writeSettings) stores.push(STORE_SETTINGS);

        const tx = db.transaction(stores, 'readwrite');
        if (readingsToPut.length > 0) {
          const rStore = tx.objectStore(STORE_READINGS);
          for (const rec of readingsToPut) {
            const req = rStore.put(rec);
            req.onerror = () => finish(false);
          }
        }
        if (queueToPut.length > 0) {
          const qStore = tx.objectStore(STORE_SYNC_QUEUE);
          for (const op of queueToPut) {
            const req = qStore.put(op);
            req.onerror = () => finish(false);
          }
        }
        if (writeSettings && fallback.settings) {
          const sReq = tx.objectStore(STORE_SETTINGS).put({
            key: 'user_settings',
            value: fallback.settings,
            updatedAt: fallback.settingsUpdatedAt ?? new Date().toISOString(),
          } satisfies SettingsStoreRecord);
          sReq.onerror = () => finish(false);
        }

        tx.oncomplete = () => {
          clearFallbackSafely();
          finish(true);
        };
        tx.onerror = () => finish(false);
        tx.onabort = () => finish(false);
      } catch {
        if (activeDb === db) {
          closeDatabaseConnection();
        }
        finish(false);
      }
    });

    return committed;
  })();

  pendingReconcilePromise = run;
  try {
    return await run;
  } finally {
    if (pendingReconcilePromise === run) {
      pendingReconcilePromise = null;
    }
  }
}

function loadSettingsFromFallback(
  options?: AdditionalTraditionsVisibilityOptions
): UserSettings {
  return sanitizeUserSettings(readFallback().settings ?? DEFAULT_SETTINGS, options);
}

async function safeMigrateReadings(readings: ReadingRecord[]): Promise<ReadingRecord[]> {
  if (readings.length === 0 || !needsLegacyReadingMigration(readings)) {
    return readings;
  }
  try {
    const { migrateLegacyReadings } = await import('../data/knowledge/cardsV4');
    return (await migrateLegacyReadings(readings)).migrated;
  } catch (err) {
    console.warn(
      '[arcana/storage] Failed to migrate legacy readings; returning unmigrated readings:',
      err
    );
    return readings;
  }
}

async function loadReadingsFromFallback(): Promise<ReadingRecord[]> {
  const raw = readFallback()
    .readings.filter((r) => !r.deletedAt)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return safeMigrateReadings(raw);
}

function loadSyncQueueCountFromFallback(): number {
  return readFallback().syncQueue.filter((op) => op.status !== 'synced').length;
}

export async function loadSettings(
  options?: AdditionalTraditionsVisibilityOptions
): Promise<UserSettings> {
  const db = await openDatabase();
  if (!db) return loadSettingsFromFallback(options);

  await reconcileFallbackToIdb(db);

  return new Promise((resolve) => {
    let settled = false;
    const resolveFallback = (reason: unknown) => {
      if (settled) return;
      settled = true;
      console.warn('[arcana/storage] Failed to read settings from IndexedDB, using fallback:', reason);
      resolve(loadSettingsFromFallback(options));
    };

    try {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const store = tx.objectStore(STORE_SETTINGS);
      const req = store.get('user_settings');
      req.onsuccess = () => {
        if (settled) return;
        try {
          const record = req.result as SettingsStoreRecord | undefined;
          const fallback = readFallback();
          if (hasRawFallbackEntry() && shouldPreferFallbackSettings(record, fallback)) {
            settled = true;
            resolve(sanitizeUserSettings(fallback.settings ?? DEFAULT_SETTINGS, options));
            return;
          }
          const normalized = normalizeInterpretationSettings(record?.value);
          settled = true;
          resolve(sanitizeUserSettings(normalized, options));
        } catch (err) {
          resolveFallback(err);
        }
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      if (activeDb === db) {
        closeDatabaseConnection();
      }
      resolveFallback(err);
    }
  });
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const normalized = normalizeInterpretationSettings(settings);
  const nowIso = new Date().toISOString();

  const saveToFallback = (): void => {
    const state = readFallback();
    writeFallback({
      ...state,
      settings: normalized,
      settingsUpdatedAt: nowIso,
      hasExplicitSettings: true,
    });
  };

  const db = await openDatabase();
  if (!db) {
    saveToFallback();
    return;
  }

  try {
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
        const req = tx.objectStore(STORE_SETTINGS).put({
          key: 'user_settings',
          value: normalized,
          updatedAt: nowIso,
        } satisfies SettingsStoreRecord);
        req.onerror = () => fail(createIdbTransactionError('error', req.error ?? tx.error));
        tx.oncomplete = succeed;
        tx.onerror = () => fail(createIdbTransactionError('error', tx.error ?? req.error));
        tx.onabort = () => fail(createIdbTransactionError('abort', tx.error));
      } catch (err) {
        if (activeDb === db) {
          closeDatabaseConnection();
        }
        fail(createIdbTransactionError('error', err));
      }
    });
    if (hasRawFallbackEntry()) {
      await reconcileFallbackToIdb(db);
    }
  } catch (idbErr) {
    const storageErr =
      idbErr instanceof StorageError ? idbErr : createIdbTransactionError('error', idbErr);
    console.warn(
      '[arcana/storage] IndexedDB saveSettings failed, falling back to localStorage:',
      storageErr
    );
    try {
      saveToFallback();
    } catch (fallbackErr) {
      throw combineWriteFailure(storageErr, fallbackErr);
    }
  }
}

export async function loadReadings(): Promise<ReadingRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return loadReadingsFromFallback();
  }

  await reconcileFallbackToIdb(db);

  return new Promise((resolve) => {
    let settled = false;
    let idbDataReady = false;
    const resolveFallback = (reason: unknown) => {
      if (settled || idbDataReady) return;
      settled = true;
      console.warn('[arcana/storage] Failed to read readings from IndexedDB, using fallback:', reason);
      void loadReadingsFromFallback()
        .then(resolve)
        .catch(() => resolve([]));
    };

    try {
      const tx = db.transaction(STORE_READINGS, 'readonly');
      const req = tx.objectStore(STORE_READINGS).getAll();
      req.onsuccess = () => {
        if (settled) return;
        idbDataReady = true;
        void (async () => {
          try {
            const rawList = Array.isArray(req.result) ? req.result : [];
            const idbReadings = rawList.filter(isValidStoredReading);
            const mergedAll = hasRawFallbackEntry()
              ? mergeReadingLists(idbReadings, readFallback().readings)
              : idbReadings;
            const active = mergedAll
              .filter((r) => !r.deletedAt)
              .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
            const migrated = await safeMigrateReadings(active);
            if (!settled) {
              settled = true;
              resolve(migrated);
            }
          } catch (err) {
            idbDataReady = false;
            resolveFallback(err);
          }
        })();
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      if (activeDb === db) {
        closeDatabaseConnection();
      }
      resolveFallback(err);
    }
  });
}

export async function upsertReading(
  reading: ReadingRecord,
  enqueueSync: boolean
): Promise<void> {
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

  const saveToFallback = (): void => {
    const state = readFallback();
    const mergedReadings = mergeReadingLists(state.readings, [reading]);
    const nextQueue = syncOp ? mergeSyncQueues(state.syncQueue, [syncOp]) : state.syncQueue;
    writeFallback({ ...state, readings: mergedReadings, syncQueue: nextQueue });
  };

  const db = await openDatabase();
  if (!db) {
    saveToFallback();
    return;
  }

  try {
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
        if (activeDb === db) {
          closeDatabaseConnection();
        }
        fail(createIdbTransactionError('error', err));
      }
    });
    if (hasRawFallbackEntry()) {
      await reconcileFallbackToIdb(db);
    }
  } catch (idbErr) {
    const storageErr =
      idbErr instanceof StorageError ? idbErr : createIdbTransactionError('error', idbErr);
    console.warn(
      '[arcana/storage] IndexedDB upsertReading failed, falling back to localStorage:',
      storageErr
    );
    try {
      saveToFallback();
    } catch (fallbackErr) {
      throw combineWriteFailure(storageErr, fallbackErr);
    }
  }
}

async function upsertReadingsBatch(readings: ReadingRecord[]): Promise<void> {
  if (readings.length === 0) return;

  const saveBatchToFallback = (): void => {
    const state = readFallback();
    const mergedReadings = mergeReadingLists(state.readings, readings);
    writeFallback({ ...state, readings: mergedReadings });
  };

  const db = await openDatabase();
  if (!db) {
    saveBatchToFallback();
    return;
  }

  try {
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
        const tx = db.transaction(STORE_READINGS, 'readwrite');
        const store = tx.objectStore(STORE_READINGS);
        for (const reading of readings) {
          const req = store.put(reading);
          req.onerror = () => fail(createIdbTransactionError('error', req.error ?? tx.error));
        }
        tx.oncomplete = succeed;
        tx.onerror = () => fail(createIdbTransactionError('error', tx.error));
        tx.onabort = () => fail(createIdbTransactionError('abort', tx.error));
      } catch (err) {
        if (activeDb === db) {
          closeDatabaseConnection();
        }
        fail(createIdbTransactionError('error', err));
      }
    });
    if (hasRawFallbackEntry()) {
      await reconcileFallbackToIdb(db);
    }
  } catch (idbErr) {
    const storageErr =
      idbErr instanceof StorageError ? idbErr : createIdbTransactionError('error', idbErr);
    console.warn(
      '[arcana/storage] IndexedDB batch import failed, falling back to localStorage:',
      storageErr
    );
    try {
      saveBatchToFallback();
    } catch (fallbackErr) {
      throw combineWriteFailure(storageErr, fallbackErr);
    }
  }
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

  await reconcileFallbackToIdb(db);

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
        try {
          const raw = Array.isArray(req.result) ? req.result : [];
          const idbOps = raw.map(normalizeSyncOp).filter((op): op is SyncOperation => op !== null);
          const mergedOps = hasRawFallbackEntry()
            ? mergeSyncQueues(idbOps, readFallback().syncQueue)
            : idbOps;
          const count = mergedOps.filter((op) => op.status !== 'synced').length;
          settled = true;
          resolve(count);
        } catch (err) {
          resolveFallback(err);
        }
      };
      req.onerror = () => resolveFallback(req.error);
      tx.onerror = () => resolveFallback(tx.error);
      tx.onabort = () => resolveFallback(tx.error ?? new Error('Transaction aborted'));
    } catch (err) {
      if (activeDb === db) {
        closeDatabaseConnection();
      }
      resolveFallback(err);
    }
  });
}

export async function exportAllLocalData(
  options?: AdditionalTraditionsVisibilityOptions
): Promise<string> {
  const [readings, settings] = await Promise.all([loadReadings(), loadSettings(options)]);
  const payload = {
    app: 'ARCANA',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings,
    readings,
  };
  return JSON.stringify(payload, null, 2);
}

async function loadAllExistingReadingsMap(): Promise<Map<string, ReadingRecord>> {
  const fallbackReadings = readFallback().readings;
  const db = await openDatabase();
  if (!db) {
    return new Map(fallbackReadings.map((r) => [r.id, r]));
  }
  await reconcileFallbackToIdb(db);
  const idbSnap = await readIdbSnapshot(db);
  const idbReadings = idbSnap ? idbSnap.readings : [];
  const merged = mergeReadingLists(idbReadings, readFallback().readings);
  return new Map(merged.map((r) => [r.id, r]));
}

export interface ImportLocalDataResult {
  readingsCount: number;
  importedCount: number;
  skippedCount: number;
  failedCount: number;
  settings?: UserSettings;
}

export async function importLocalData(
  jsonText: string,
  options?: AdditionalTraditionsVisibilityOptions
): Promise<ImportLocalDataResult> {
  const parsed = JSON.parse(jsonText) as {
    app?: string;
    readings?: unknown[];
    settings?: unknown;
  };

  if (!parsed || typeof parsed !== 'object' || parsed.app !== 'ARCANA' || !Array.isArray(parsed.readings)) {
    throw new Error('Invalid ARCANA export format');
  }

  const existingById = await loadAllExistingReadingsMap();
  const pendingById = new Map<string, ReadingRecord>();
  let skippedCount = 0;
  let failedCount = 0;

  for (const rawItem of parsed.readings) {
    if (!isValidImportReading(rawItem)) {
      failedCount += 1;
      continue;
    }

    let migratedItem: ReadingRecord | undefined = rawItem;
    if (needsLegacyReadingMigration([rawItem])) {
      try {
        const { migrateLegacyReadings } = await import('../data/knowledge/cardsV4');
        const { migrated } = await migrateLegacyReadings([rawItem]);
        migratedItem = migrated[0];
      } catch (err) {
        console.warn('[arcana/storage] Failed to migrate imported reading:', err);
        failedCount += 1;
        continue;
      }
    }
    if (!migratedItem || !isValidImportReading(migratedItem)) {
      failedCount += 1;
      continue;
    }

    const normalizedIncoming: ReadingRecord = {
      ...migratedItem,
      updatedAt: isValidReadingTimestamp(migratedItem.updatedAt)
        ? migratedItem.updatedAt
        : migratedItem.createdAt,
      revision:
        typeof migratedItem.revision === 'number' && Number.isFinite(migratedItem.revision)
          ? migratedItem.revision
          : 1,
      syncStatus: 'local-only',
    };

    const currentBest = pendingById.get(normalizedIncoming.id) ?? existingById.get(normalizedIncoming.id);
    if (currentBest) {
      const winner = pickNewerReading(normalizedIncoming, currentBest);
      if (winner === currentBest) {
        skippedCount += 1;
        continue;
      }
    }

    pendingById.set(normalizedIncoming.id, normalizedIncoming);
  }

  const readingsToWrite = Array.from(pendingById.values());
  await upsertReadingsBatch(readingsToWrite);

  let nextSettings: UserSettings | undefined;
  if (
    parsed.settings &&
    typeof parsed.settings === 'object' &&
    !Array.isArray(parsed.settings)
  ) {
    const current = await loadSettings({ showAdditionalTraditions: true });
    const incomingSettings = parsed.settings as Partial<UserSettings>;
    const preserveHiddenFields =
      !resolveShowAdditionalTraditions(options) &&
      (!Array.isArray(incomingSettings.enabledAdditionalTraditions) ||
        incomingSettings.enabledAdditionalTraditions.length === 0) &&
      (incomingSettings.interpretationDisplayMode === undefined ||
        incomingSettings.interpretationDisplayMode === 'primary');

    const persistedSettings = normalizeInterpretationSettings({
      ...current,
      ...incomingSettings,
      ...(preserveHiddenFields
        ? {
            enabledAdditionalTraditions: current.enabledAdditionalTraditions,
            interpretationDisplayMode: current.interpretationDisplayMode,
            standaloneTraditionId: current.standaloneTraditionId,
          }
        : {}),
    });
    await saveSettings(persistedSettings);
    nextSettings = sanitizeUserSettings(persistedSettings, options);
  }

  return {
    readingsCount: readingsToWrite.length,
    importedCount: readingsToWrite.length,
    skippedCount,
    failedCount,
    settings: nextSettings,
  };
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
      closeDatabaseConnection();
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
      if (activeDb === db) {
        closeDatabaseConnection();
      }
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
