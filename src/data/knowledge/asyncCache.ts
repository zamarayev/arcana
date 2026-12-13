const cacheResetters = new Set<() => void>();

export interface AsyncCache<T> {
  load: () => Promise<T>;
  getIfLoaded: () => T | undefined;
  reset: () => void;
}

export function createAsyncCache<T>(loader: () => Promise<T>): AsyncCache<T> {
  let hasValue = false;
  let cachedValue: T | undefined;
  let inFlight: Promise<T> | null = null;

  const reset = () => {
    hasValue = false;
    cachedValue = undefined;
    inFlight = null;
  };

  cacheResetters.add(reset);

  const load = (): Promise<T> => {
    if (hasValue) {
      return Promise.resolve(cachedValue as T);
    }
    if (inFlight) {
      return inFlight;
    }

    const promise = loader()
      .then((value) => {
        cachedValue = value;
        hasValue = true;
        inFlight = null;
        return value;
      })
      .catch((err) => {
        inFlight = null;
        throw err;
      });

    inFlight = promise;
    return promise;
  };

  return {
    load,
    getIfLoaded: () => (hasValue ? cachedValue : undefined),
    reset,
  };
}

export interface KeyedAsyncCache<Args extends unknown[], T> {
  load: (key: string, ...args: Args) => Promise<T>;
  getIfLoaded: (key: string) => T | undefined;
  deleteKey: (key: string) => void;
  reset: () => void;
}

export function createKeyedAsyncCache<Args extends unknown[], T>(
  loader: (...args: Args) => Promise<T>,
  maxEntries = 256
): KeyedAsyncCache<Args, T> {
  const values = new Map<string, T>();
  const inFlight = new Map<string, Promise<T>>();

  const reset = () => {
    values.clear();
    inFlight.clear();
  };

  cacheResetters.add(reset);

  const setBounded = (key: string, value: T) => {
    if (values.has(key)) {
      values.delete(key);
    } else if (values.size >= maxEntries) {
      const oldestKey = values.keys().next().value;
      if (oldestKey !== undefined) {
        values.delete(oldestKey);
      }
    }
    values.set(key, value);
  };

  const load = (key: string, ...args: Args): Promise<T> => {
    if (values.has(key)) {
      return Promise.resolve(values.get(key) as T);
    }
    const existing = inFlight.get(key);
    if (existing) {
      return existing;
    }

    const promise = loader(...args)
      .then((value) => {
        setBounded(key, value);
        inFlight.delete(key);
        return value;
      })
      .catch((err) => {
        inFlight.delete(key);
        throw err;
      });

    inFlight.set(key, promise);
    return promise;
  };

  return {
    load,
    getIfLoaded: (key: string) => (values.has(key) ? values.get(key) : undefined),
    deleteKey: (key: string) => {
      values.delete(key);
      inFlight.delete(key);
    },
    reset,
  };
}

export function resetAllKnowledgeCaches(): void {
  for (const reset of cacheResetters) {
    reset();
  }
}
