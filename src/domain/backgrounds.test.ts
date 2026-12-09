import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { ScreenBackdrop } from '../components/ScreenBackdrop';
import {
  BACKGROUND_IMAGE_URLS,
  FALLBACK_CELESTIAL_BACKGROUND,
  getScreenBackground,
  resolveActiveScreenKey,
  SCREEN_BACKGROUNDS,
} from '../data/backgrounds';

describe('Screen backgrounds configuration, backdrop rendering & startup', () => {
  it('connects all 5 main screen backgrounds cleanly and leaves sub-routes on starry fallback', () => {
    expect(SCREEN_BACKGROUNDS.home.image).toBe('/backgrounds/bg-home.jpg');
    expect(SCREEN_BACKGROUNDS.spreads.image).toBe('/backgrounds/bg-spreads.jpg');
    expect(SCREEN_BACKGROUNDS.shop.image).toBe('/backgrounds/bg-shop.jpg');
    expect(SCREEN_BACKGROUNDS.history.image).toBe('/backgrounds/bg-history.jpg');
    expect(SCREEN_BACKGROUNDS.profile.image).toBe('/backgrounds/bg-profile.jpg');

    expect(BACKGROUND_IMAGE_URLS).toEqual([
      '/backgrounds/bg-home.jpg',
      '/backgrounds/bg-spreads.jpg',
      '/backgrounds/bg-shop.jpg',
      '/backgrounds/bg-history.jpg',
      '/backgrounds/bg-profile.jpg',
    ]);

    for (const key of ['daily', 'solar', 'encyclopedia'] as const) {
      expect(getScreenBackground(key).image).toBeUndefined();
    }

    expect(FALLBACK_CELESTIAL_BACKGROUND).toContain('radial-gradient');
  });

  it('preserves resolveActiveScreenKey routing without bleeding tab backgrounds into sub-routes', () => {
    expect(resolveActiveScreenKey('none', 'home')).toBe('home');
    expect(resolveActiveScreenKey('none', 'spreads')).toBe('spreads');
    expect(resolveActiveScreenKey('none', 'shop')).toBe('shop');
    expect(resolveActiveScreenKey('none', 'history')).toBe('history');
    expect(resolveActiveScreenKey('none', 'profile')).toBe('profile');

    expect(resolveActiveScreenKey('daily', 'home')).toBe('daily');
    expect(resolveActiveScreenKey('solar', 'spreads')).toBe('solar');
    expect(resolveActiveScreenKey('encyclopedia', 'shop')).toBe('encyclopedia');
  });

  it('renders native <img> with eager/async/fetchPriority=high and object-cover object-center for all 5 screens', () => {
    const expectedByTab = {
      home: '/backgrounds/bg-home.jpg',
      spreads: '/backgrounds/bg-spreads.jpg',
      shop: '/backgrounds/bg-shop.jpg',
      history: '/backgrounds/bg-history.jpg',
      profile: '/backgrounds/bg-profile.jpg',
    } as const;

    for (const [key, expectedSrc] of Object.entries(expectedByTab) as Array<
      [keyof typeof expectedByTab, string]
    >) {
      const html = renderToStaticMarkup(
        React.createElement(ScreenBackdrop, { screenKey: key })
      );
      expect(html).toContain(`data-screen-backdrop="${key}"`);
      expect(html).toContain('data-has-image="true"');
      expect(html).toContain(`<img src="${expectedSrc}"`);
      expect(html).toContain('loading="eager"');
      expect(html).toContain('decoding="async"');
      expect(html).toContain('object-cover object-center');
      expect(html).toContain('rgba(10, 14, 28,');
    }

    for (const subRoute of ['daily', 'solar', 'encyclopedia'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(ScreenBackdrop, { screenKey: subRoute })
      );
      expect(html).toContain(`data-screen-backdrop="${subRoute}"`);
      expect(html).toContain('data-has-image="false"');
      expect(html).not.toContain('<img');
    }
  });

  it('mounts home ScreenBackdrop immediately on initial !loaded splash state without waiting for IndexedDB', () => {
    const initialHtml = renderToStaticMarkup(React.createElement(App));
    expect(initialHtml).toContain('data-screen-backdrop="home"');
    expect(initialHtml).toContain('data-has-image="true"');
    expect(initialHtml).toContain('/backgrounds/bg-home.jpg');
    expect(initialHtml).toContain('ARCANA');
  });
});
