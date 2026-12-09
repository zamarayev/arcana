import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BACKGROUND_IMAGE_URLS,
  FALLBACK_CELESTIAL_BACKGROUND,
  getScreenBackground,
  type ScreenBackgroundKey,
} from '../data/backgrounds';

interface ScreenBackdropProps {
  screenKey: ScreenBackgroundKey;
}

const PREFETCHED_URLS = new Set<string>();

export const ScreenBackdrop: React.FC<ScreenBackdropProps> = ({ screenKey }) => {
  const config = getScreenBackground(screenKey);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [siblingPrefetchStarted, setSiblingPrefetchStarted] = useState(false);

  const activeImage =
    config.image && !failedImages[config.image] ? config.image : undefined;
  const isActiveLoaded = Boolean(activeImage && loadedImages[activeImage]);

  const markLoaded = useCallback((src: string) => {
    PREFETCHED_URLS.add(src);
    setLoadedImages((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  const markFailed = useCallback((src: string) => {
    setFailedImages((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  // Handle images that are already cached synchronously when switching tabs
  useEffect(() => {
    const imgEl = imgRef.current;
    if (!activeImage || !imgEl) return;
    if (imgEl.complete && imgEl.naturalWidth > 0 && !loadedImages[activeImage]) {
      if (typeof imgEl.decode === 'function') {
        void imgEl
          .decode()
          .catch(() => undefined)
          .finally(() => markLoaded(activeImage));
      } else {
        markLoaded(activeImage);
      }
    }
  }, [activeImage, loadedImages, markLoaded]);

  // Low-priority background preloading for sibling tabs only after the active background settles
  useEffect(() => {
    if (siblingPrefetchStarted) return;
    if (config.image && !loadedImages[config.image] && !failedImages[config.image]) {
      return;
    }
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;

    const remaining = BACKGROUND_IMAGE_URLS.filter(
      (url) => url !== activeImage && !loadedImages[url] && !failedImages[url] && !PREFETCHED_URLS.has(url)
    );
    if (remaining.length === 0) return;

    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const startPrefetch = () => {
      if (cancelled) return;
      setSiblingPrefetchStarted(true);

      let index = 0;
      const loadNext = () => {
        if (cancelled || index >= remaining.length) return;
        const url = remaining[index];
        index += 1;
        if (PREFETCHED_URLS.has(url)) {
          loadNext();
          return;
        }
        PREFETCHED_URLS.add(url);
        const img = new Image();
        (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
        img.decoding = 'async';
        const onSettled = () => {
          if (cancelled) return;
          if (typeof img.decode === 'function' && img.naturalWidth > 0) {
            void img
              .decode()
              .catch(() => undefined)
              .finally(() => {
                if (!cancelled) {
                  markLoaded(url);
                  window.setTimeout(loadNext, 120);
                }
              });
          } else {
            if (img.naturalWidth > 0) markLoaded(url);
            window.setTimeout(loadNext, 120);
          }
        };
        img.onload = onSettled;
        img.onerror = () => {
          if (!cancelled) {
            window.setTimeout(loadNext, 120);
          }
        };
        img.src = url;
      };

      loadNext();
    };

    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof winWithIdle.requestIdleCallback === 'function') {
      idleId = winWithIdle.requestIdleCallback(startPrefetch, { timeout: 1500 });
    } else {
      timerId = window.setTimeout(startPrefetch, 450);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof winWithIdle.cancelIdleCallback === 'function') {
        winWithIdle.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [activeImage, config.image, failedImages, loadedImages, markLoaded, siblingPrefetchStarted]);

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const imgEl = e.currentTarget;
    const src = imgEl.getAttribute('src') ?? activeImage;
    if (!src) return;
    if (typeof imgEl.decode === 'function') {
      void imgEl
        .decode()
        .catch(() => undefined)
        .finally(() => markLoaded(src));
    } else {
      markLoaded(src);
    }
  };

  const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const src = e.currentTarget.getAttribute('src') ?? activeImage;
    if (src) markFailed(src);
  };

  const baseOpacity = Math.min(0.55, Math.max(0.35, config.overlayOpacity ?? 0.44));
  const midOpacity = Math.max(0.35, Number((baseOpacity - 0.08).toFixed(2)));
  const bottomOpacity = Math.min(0.55, Number((baseOpacity + 0.08).toFixed(2)));

  return (
    <div
      aria-hidden="true"
      data-screen-backdrop={screenKey}
      data-has-image={activeImage ? 'true' : 'false'}
      data-image-loaded={isActiveLoaded ? 'true' : 'false'}
      className="pointer-events-none fixed inset-x-0 top-12 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] z-0 overflow-hidden bg-[#101321] md:top-16 md:bottom-0"
    >
      {/* Atmospheric starry indigo fallback layer */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: FALLBACK_CELESTIAL_BACKGROUND }}
      />

      {/* Active screen artwork via native <img> (no duplicate new Image() for active background) */}
      {activeImage && (
        <img
          ref={imgRef}
          key={activeImage}
          src={activeImage}
          alt=""
          loading="eager"
          decoding="async"
          fetchPriority="high"
          draggable={false}
          onLoad={handleImgLoad}
          onError={handleImgError}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
            isActiveLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Soft dark contrast scrim preserving text & card readability */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(10, 14, 28, ${baseOpacity}) 0%, rgba(10, 14, 28, ${midOpacity}) 46%, rgba(10, 14, 28, ${bottomOpacity}) 100%)`,
        }}
      />
    </div>
  );
};
