import { useCallback, useEffect, useRef, useState } from 'react';
import type { AsyncCache, KeyedAsyncCache } from '../data/knowledge/asyncCache';

export type AsyncResourceStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AsyncResourceState<T> {
  status: AsyncResourceStatus;
  data: T | undefined;
  error: Error | null;
  retry: () => void;
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

export function useAsyncCachedResource<T>(
  cache: AsyncCache<T>,
  enabled = true
): AsyncResourceState<T> {
  const syncValue = enabled ? cache.getIfLoaded() : undefined;
  const [, setVersion] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    if (cache.getIfLoaded() !== undefined) {
      setError(null);
      return;
    }

    let cancelled = false;
    setError(null);

    cache
      .load()
      .then(() => {
        if (!cancelled) {
          setError(null);
          setVersion((v) => v + 1);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(toError(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cache, enabled, retryNonce]);

  const retry = useCallback(() => {
    cache.reset();
    setError(null);
    setRetryNonce((n) => n + 1);
  }, [cache]);

  if (!enabled) {
    return { status: 'idle', data: undefined, error: null, retry };
  }
  if (syncValue !== undefined) {
    return { status: 'ready', data: syncValue, error: null, retry };
  }
  if (error) {
    return { status: 'error', data: undefined, error, retry };
  }
  return { status: 'loading', data: undefined, error: null, retry };
}

export function useKeyedAsyncResource<Args extends unknown[], T>(
  cache: KeyedAsyncCache<Args, T>,
  key: string | null,
  args: Args
): AsyncResourceState<T> {
  const syncValue = key ? cache.getIfLoaded(key) : undefined;
  const [, setVersion] = useState(0);
  const [errorState, setErrorState] = useState<{ key: string; error: Error } | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const argsRef = useRef<Args>(args);
  argsRef.current = args;

  useEffect(() => {
    if (!key) return;
    if (cache.getIfLoaded(key) !== undefined) {
      setErrorState((prev) => (prev?.key === key ? null : prev));
      return;
    }

    let cancelled = false;
    setErrorState((prev) => (prev?.key === key ? null : prev));

    cache
      .load(key, ...argsRef.current)
      .then(() => {
        if (!cancelled) {
          setErrorState((prev) => (prev?.key === key ? null : prev));
          setVersion((v) => v + 1);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorState({ key, error: toError(err) });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cache, key, retryNonce]);

  const retry = useCallback(() => {
    if (key) {
      cache.deleteKey(key);
    }
    setErrorState(null);
    setRetryNonce((n) => n + 1);
  }, [cache, key]);

  if (!key) {
    return { status: 'idle', data: undefined, error: null, retry };
  }
  if (syncValue !== undefined) {
    return { status: 'ready', data: syncValue, error: null, retry };
  }
  if (errorState && errorState.key === key) {
    return { status: 'error', data: undefined, error: errorState.error, retry };
  }
  return { status: 'loading', data: undefined, error: null, retry };
}
