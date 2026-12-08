import React, { useEffect, useState } from 'react';
import {
  FALLBACK_CELESTIAL_BACKGROUND,
  getScreenBackground,
  type ScreenBackgroundKey,
} from '../data/backgrounds';

interface ScreenBackdropProps {
  screenKey: ScreenBackgroundKey;
}

export const ScreenBackdrop: React.FC<ScreenBackdropProps> = ({ screenKey }) => {
  const config = getScreenBackground(screenKey);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const src = config.image;
    if (!src || failedImages[src] || typeof Image === 'undefined') return;
    let cancelled = false;
    const probe = new Image();
    probe.onerror = () => {
      if (!cancelled) {
        setFailedImages((prev) => ({ ...prev, [src]: true }));
      }
    };
    probe.src = src;
    return () => {
      cancelled = true;
    };
  }, [config.image, failedImages]);

  const activeImage =
    config.image && !failedImages[config.image] ? config.image : undefined;

  const baseOpacity = Math.min(0.55, Math.max(0.35, config.overlayOpacity ?? 0.45));
  const midOpacity = Math.max(0.35, Number((baseOpacity - 0.08).toFixed(2)));
  const bottomOpacity = Math.min(0.55, Number((baseOpacity + 0.08).toFixed(2)));

  return (
    <div
      aria-hidden="true"
      data-screen-backdrop={screenKey}
      data-has-image={activeImage ? 'true' : 'false'}
      className="pointer-events-none fixed inset-x-0 top-12 bottom-14 z-0 overflow-hidden bg-[#101321] md:top-16 md:bottom-0"
    >
      {/* Atmospheric starry indigo fallback layer */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: FALLBACK_CELESTIAL_BACKGROUND }}
      />

      {/* Screen-specific framed artwork when configured */}
      {activeImage && (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-500"
          style={{ backgroundImage: `url("${activeImage}")` }}
        />
      )}

      {/* Soft dark gradient overlay preserving text & card readability */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(10, 14, 28, ${baseOpacity}) 0%, rgba(10, 14, 28, ${midOpacity}) 46%, rgba(10, 14, 28, ${bottomOpacity}) 100%)`,
        }}
      />
    </div>
  );
};
