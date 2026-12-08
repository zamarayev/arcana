import type { MainTab } from '../components/Navigation';

export type ScreenBackgroundKey =
  | MainTab
  | 'daily'
  | 'solar'
  | 'encyclopedia';

export interface ScreenBackgroundConfig {
  /** Path under `public/` (e.g. '/backgrounds/bg-home.jpg'). Omit to use fallback celestial gradient. */
  image?: string;
  /** Dark contrast overlay opacity between 0.35 and 0.55 (defaults to 0.45). */
  overlayOpacity?: number;
}

/**
 * Fallback background used when a screen has no custom image yet.
 * Deep starry midnight indigo matching bg-home.jpg and bg-spreads.jpg without referencing missing files.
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
 * To enable a background image for another screen later (e.g. shop, history, profile, encyclopedia),
 * drop the file into `public/backgrounds/` and add `{ image: '/backgrounds/bg-<name>.jpg' }` below.
 */
export const SCREEN_BACKGROUNDS: Record<ScreenBackgroundKey, ScreenBackgroundConfig> = {
  home: { image: '/backgrounds/bg-home.jpg', overlayOpacity: 0.44 },
  spreads: { image: '/backgrounds/bg-spreads.jpg', overlayOpacity: 0.48 },
  shop: {},
  history: {},
  profile: {},
  daily: {},
  solar: {},
  encyclopedia: {},
};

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
