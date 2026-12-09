import type { MainTab } from '../components/Navigation';

export type ScreenBackgroundKey =
  | MainTab
  | 'daily'
  | 'solar'
  | 'encyclopedia';

export interface ScreenBackgroundConfig {
  /** Path under `public/` (e.g. '/backgrounds/bg-home.jpg'). Omit to use fallback celestial gradient. */
  image?: string;
  /** Dark contrast overlay opacity between 0.35 and 0.55 (defaults to 0.44). */
  overlayOpacity?: number;
}

/**
 * Fallback background used when a screen has no custom image yet or fails to load.
 * Deep starry midnight indigo matching the five ARCANA backgrounds without referencing missing files.
 */
export const FALLBACK_CELESTIAL_BACKGROUND = [
  'radial-gradient(1.5px 1.5px at 18% 22%, rgba(210, 185, 130, 0.55) 0%, transparent 100%)',
  'radial-gradient(1px 1px at 76% 16%, rgba(245, 241, 245, 0.5) 0%, transparent 100%)',
  'radial-gradient(1.5px 1.5px at 64% 68%, rgba(210, 185, 130, 0.42) 0%, transparent 100%)',
  'radial-gradient(1px 1px at 28% 74%, rgba(201, 197, 208, 0.42) 0%, transparent 100%)',
  'radial-gradient(1.5px 1.5px at 84% 82%, rgba(210, 185, 130, 0.35) 0%, transparent 100%)',
  'radial-gradient(ellipse 85% 58% at 50% 24%, rgba(44, 52, 92, 0.44) 0%, rgba(23, 25, 35, 0.9) 60%, #101321 100%)',
].join(', ');

/**
 * Unified screen-to-background registry for ARCANA.
 * To enable a background image for another route later (e.g. daily, solar, encyclopedia),
 * place the file in `public/backgrounds/` and add `{ image: '/backgrounds/bg-<name>.jpg' }`.
 */
export const SCREEN_BACKGROUNDS: Record<ScreenBackgroundKey, ScreenBackgroundConfig> = {
  home: { image: '/backgrounds/bg-home.jpg', overlayOpacity: 0.42 },
  spreads: { image: '/backgrounds/bg-spreads.jpg', overlayOpacity: 0.46 },
  shop: { image: '/backgrounds/bg-shop.jpg', overlayOpacity: 0.44 },
  history: { image: '/backgrounds/bg-history.jpg', overlayOpacity: 0.44 },
  profile: { image: '/backgrounds/bg-profile.jpg', overlayOpacity: 0.44 },
  daily: {},
  solar: {},
  encyclopedia: {},
};

/**
 * Ordered list of configured background image URLs for low-priority idle prefetching.
 * Home is first as the critical entry screen.
 */
export const BACKGROUND_IMAGE_URLS: readonly string[] = Array.from(
  new Set(
    Object.values(SCREEN_BACKGROUNDS)
      .map((entry) => entry.image)
      .filter((src): src is string => Boolean(src))
  )
);

export function resolveActiveScreenKey(
  subRoute: 'none' | 'daily' | 'solar' | 'encyclopedia',
  activeTab: MainTab
): ScreenBackgroundKey {
  if (subRoute !== 'none') return subRoute;
  return activeTab;
}

export function getScreenBackground(screenKey: ScreenBackgroundKey): ScreenBackgroundConfig {
  return SCREEN_BACKGROUNDS[screenKey] ?? {};
}
