import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScreenBackdrop } from '../components/ScreenBackdrop';
import {
  FALLBACK_CELESTIAL_BACKGROUND,
  getScreenBackground,
  resolveActiveScreenKey,
  SCREEN_BACKGROUNDS,
} from '../data/backgrounds';

describe('Screen backgrounds configuration & backdrop rendering', () => {
  it('maps home and spreads to public background paths and falls back cleanly for other screens', () => {
    expect(SCREEN_BACKGROUNDS.home.image).toBe('/backgrounds/bg-home.jpg');
    expect(SCREEN_BACKGROUNDS.spreads.image).toBe('/backgrounds/bg-spreads.jpg');

    for (const key of ['shop', 'history', 'profile', 'daily', 'solar', 'encyclopedia'] as const) {
      expect(getScreenBackground(key).image).toBeUndefined();
    }

    expect(FALLBACK_CELESTIAL_BACKGROUND).toContain('radial-gradient');
  });

  it('prioritizes active subRoute over main tab when resolving background key', () => {
    expect(resolveActiveScreenKey('none', 'home')).toBe('home');
    expect(resolveActiveScreenKey('none', 'spreads')).toBe('spreads');
    expect(resolveActiveScreenKey('daily', 'home')).toBe('daily');
    expect(resolveActiveScreenKey('solar', 'spreads')).toBe('solar');
    expect(resolveActiveScreenKey('encyclopedia', 'home')).toBe('encyclopedia');
  });

  it('renders adaptive fixed cover/center backdrop with dark contrast overlay for imaged screens and starry fallback otherwise', () => {
    const homeHtml = renderToStaticMarkup(
      React.createElement(ScreenBackdrop, { screenKey: 'home' })
    );
    expect(homeHtml).toContain('data-screen-backdrop="home"');
    expect(homeHtml).toContain('data-has-image="true"');
    expect(homeHtml).toContain('/backgrounds/bg-home.jpg');
    expect(homeHtml).toContain('bg-cover bg-center bg-no-repeat');
    expect(homeHtml).toContain('rgba(10, 14, 28,');

    const spreadsHtml = renderToStaticMarkup(
      React.createElement(ScreenBackdrop, { screenKey: 'spreads' })
    );
    expect(spreadsHtml).toContain('data-has-image="true"');
    expect(spreadsHtml).toContain('/backgrounds/bg-spreads.jpg');

    const shopHtml = renderToStaticMarkup(
      React.createElement(ScreenBackdrop, { screenKey: 'shop' })
    );
    expect(shopHtml).toContain('data-screen-backdrop="shop"');
    expect(shopHtml).toContain('data-has-image="false"');
    expect(shopHtml).not.toContain('/backgrounds/bg-shop.jpg');
  });
});
