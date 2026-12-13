import { afterEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';
import packageJsonRaw from '../../package.json?raw';
import mainSource from '../main.tsx?raw';
import viteConfigSource from '../../vite.config.ts?raw';
import manifestJson from '../../public/manifest.webmanifest?raw';
import appleTouchIconUrl from '../../public/apple-touch-icon.png?inline';
import pwa192Url from '../../public/pwa-192x192.png?inline';
import pwa512Url from '../../public/pwa-512x512.png?inline';
import pwaMaskable512Url from '../../public/pwa-maskable-512x512.png?inline';
import arcanaIconSvg from '../../public/arcana-icon.svg?raw';
import { UI_COPY } from '../i18n/translations';

vi.mock('virtual:pwa-register', () => ({
  registerSW: vi.fn(),
}));

import { clearLegacyServiceWorkerCaches } from '../main';

const ICON_DATA_BY_SRC: Record<string, string> = {
  '/pwa-192x192.png': pwa192Url,
  '/pwa-512x512.png': pwa512Url,
  '/pwa-maskable-512x512.png': pwaMaskable512Url,
  '/arcana-icon.svg': arcanaIconSvg,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Batch 6B.4 & 6B.4a — Local Fonts, PNG PWA Icons, Manifest & Offline-First SW Config', () => {
  it('removes external Google Fonts CDN links and includes apple-touch-icon & iOS PWA meta tags in index.html', () => {
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com/i);
    expect(indexHtml).not.toMatch(/fonts\.gstatic\.com/i);
    expect(indexHtml).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(indexHtml).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
    expect(indexHtml).toContain('<meta name="apple-mobile-web-app-capable" content="yes" />');
    expect(indexHtml).toContain('<meta name="mobile-web-app-capable" content="yes" />');
  });

  it('imports local Manrope and Cormorant Garamond fonts and virtual:pwa-register in main.tsx', () => {
    expect(mainSource).toContain("@fontsource/manrope/cyrillic-400.css");
    expect(mainSource).toContain("@fontsource/cormorant-garamond/cyrillic-500.css");
    expect(mainSource).toContain("from 'virtual:pwa-register'");
  });

  it('validates manifest.webmanifest fields and verifies PNG icon files exist in public/', () => {
    const manifest = JSON.parse(manifestJson) as {
      id?: string;
      start_url?: string;
      scope?: string;
      short_name?: string;
      display?: string;
      icons?: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };

    expect(manifest.id).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect((manifest.short_name ?? '').length).toBeLessThanOrEqual(12);

    const icons = manifest.icons ?? [];
    for (const icon of icons) {
      expect(icon.purpose).not.toBe('any maskable');
      const asset = ICON_DATA_BY_SRC[icon.src];
      expect(asset).toBeDefined();
      if (icon.type === 'image/png') {
        expect(asset).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
      }
    }

    expect(
      icons.some((i) => i.sizes === '192x192' && i.type === 'image/png' && i.purpose === 'any')
    ).toBe(true);
    expect(
      icons.some((i) => i.sizes === '512x512' && i.type === 'image/png' && i.purpose === 'any')
    ).toBe(true);
    expect(
      icons.some((i) => i.sizes === '512x512' && i.type === 'image/png' && i.purpose === 'maskable')
    ).toBe(true);
    expect(appleTouchIconUrl).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
  });

  it('provides localized PWA install copy in RU, UK, and EN without cross-locale leaks', () => {
    for (const locale of ['ru', 'uk', 'en'] as const) {
      const pwa = UI_COPY[locale].pwa;
      expect(pwa.installApp.length).toBeGreaterThan(0);
      expect(pwa.installShort.length).toBeGreaterThan(0);
      expect(pwa.installIos.length).toBeGreaterThan(0);
      expect(pwa.iosTitle.length).toBeGreaterThan(0);
      expect(pwa.iosStep1.length).toBeGreaterThan(0);
      expect(pwa.iosStep2.length).toBeGreaterThan(0);
    }

    const ukValues = Object.values(UI_COPY.uk.pwa).join(' ');
    expect(ukValues).not.toMatch(/[ыэёъЫЭЁЪ]/);

    const enValues = Object.values(UI_COPY.en.pwa).join(' ');
    expect(enValues).not.toMatch(/[\u0400-\u04FF]/);
  });

  it('configures Workbox precache for shell/JS/CSS/woff2 only, bounded runtime cache, and disables devOptions', () => {
    expect(viteConfigSource).toContain('VitePWA(');
    expect(viteConfigSource).toContain('assets/*.{js,css,woff2}');
    expect(viteConfigSource).toContain("'assets/*.webp'");
    expect(viteConfigSource).toContain("'assets/aistudio/**'");
    expect(viteConfigSource).toContain("cacheName: 'arcana-card-art-v1'");
    expect(viteConfigSource).toContain('maxEntries: 40');
    expect(viteConfigSource).toContain('arcanaPruneDistAistudioDuplicatesPlugin');
    expect(viteConfigSource).not.toMatch(/devOptions\s*:\s*\{[^}]*enabled\s*:\s*true/s);
  });

  it('places vite-plugin-pwa in devDependencies (not dependencies) in package.json', () => {
    const pkg = JSON.parse(packageJsonRaw) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.['vite-plugin-pwa']).toBeUndefined();
    expect(pkg.devDependencies?.['vite-plugin-pwa']).toBeDefined();
  });

  it('deletes stale arcana-shell-v3 cache in try/catch during SW registration without throwing on errors', async () => {
    const deleteMock = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('caches', { delete: deleteMock });

    await clearLegacyServiceWorkerCaches();
    expect(deleteMock).toHaveBeenCalledWith('arcana-shell-v3');

    const failingDelete = vi.fn().mockRejectedValue(new Error('CacheStorage restricted'));
    vi.stubGlobal('caches', { delete: failingDelete });
    await expect(clearLegacyServiceWorkerCaches()).resolves.toBeUndefined();
    expect(mainSource).toContain("caches.delete('arcana-shell-v3')");
  });
});
