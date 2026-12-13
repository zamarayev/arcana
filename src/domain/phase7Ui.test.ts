import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SHOP_PRODUCTS } from '../data/shop';
import shopDataRaw from '../data/shop.ts?raw';
import shopViewRaw from '../views/ShopView.tsx?raw';
import homeViewRaw from '../views/HomeView.tsx?raw';
import { ShopView } from '../views/ShopView';
import { UI_COPY } from '../i18n/translations';

const uiRawModules = import.meta.glob<string>(
  ['../components/**/*.tsx', '../views/**/*.tsx', '../App.tsx'],
  { eager: true, query: '?raw', import: 'default' }
);

describe('Phase 7 — Honest Demo Showcase, WCAG Contrast & Mobile 360px Layout Hygiene', () => {
  it('removes all example.org URLs from shop data and ShopView', () => {
    expect(shopDataRaw).not.toMatch(/example\.org/i);
    expect(shopViewRaw).not.toMatch(/example\.org/i);
    for (const product of SHOP_PRODUCTS) {
      expect(product.externalUrl).toBeUndefined();
      expect(product.isDemoItem).toBe(true);
    }
  });

  it('renders ShopView as an honest non-clickable demo showcase without anchor links across RU/UK/EN', () => {
    for (const locale of ['ru', 'uk', 'en'] as const) {
      const html = renderToStaticMarkup(React.createElement(ShopView, { locale }));
      expect(html).not.toContain('<a ');
      expect(html).not.toMatch(/example\.org/i);
      expect(html).toContain(UI_COPY[locale].shop.demoShowcaseLabel);
      expect(html).toContain(UI_COPY[locale].shop.externalNotice);
      expect(html).toContain(UI_COPY[locale].shop.subtitle);
    }

    const ukShopText = Object.values(UI_COPY.uk.shop).join(' ');
    expect(ukShopText).not.toMatch(/[ыэёъЫЭЁЪ]/);

    const enShopText = Object.values(UI_COPY.en.shop).join(' ');
    expect(enShopText).not.toMatch(/[\u0400-\u04FF]/);
  });

  it('shows visible Demo badge and Example seller prefix on every isDemoItem card across RU/UK/EN', () => {
    const demoProducts = SHOP_PRODUCTS.filter((p) => p.isDemoItem);
    expect(demoProducts.length).toBe(SHOP_PRODUCTS.length);

    const expectedBadges = { ru: 'Демо', uk: 'Демо', en: 'Demo' } as const;
    const expectedSellers = {
      ru: 'Пример продавца',
      uk: 'Приклад продавця',
      en: 'Example seller',
    } as const;

    for (const locale of ['ru', 'uk', 'en'] as const) {
      const html = renderToStaticMarkup(React.createElement(ShopView, { locale }));
      const cardBlocks = html.match(/<article[\s\S]*?<\/article>/g) ?? [];
      expect(cardBlocks).toHaveLength(demoProducts.length);

      for (const product of demoProducts) {
        const cardHtml = cardBlocks.find((block) => block.includes(`>${product.priceAmount} ${product.currency}<`));
        expect(cardHtml, `Missing card HTML for ${product.id} in ${locale}`).toBeDefined();
        if (!cardHtml) {
          throw new Error(`Missing card HTML for ${product.id} in ${locale}`);
        }
        expect(cardHtml).toContain('data-testid="shop-demo-badge"');
        expect(cardHtml).toContain(`>${expectedBadges[locale]}<`);
        expect(cardHtml).toContain(`${expectedSellers[locale]}:`);
      }
    }
  });

  it('eliminates low-contrast #77718D and #8E89A2 text/placeholder tokens across all components and views', () => {
    const entries = Object.entries(uiRawModules).filter(
      ([file]) => !file.endsWith('.test.tsx')
    );
    expect(entries.length).toBeGreaterThan(10);

    for (const [file, source] of entries) {
      expect(source, `Found low-contrast placeholder-[#77718D] in ${file}`).not.toContain(
        'placeholder-[#77718D]'
      );
      expect(source, `Found low-contrast text-[#77718D] in ${file}`).not.toContain(
        'text-[#77718D]'
      );
      expect(source, `Found low-contrast #8E89A2 in ${file}`).not.toMatch(/#8E89A2/i);
    }
  });

  it('uses flexible flow hero sizing in HomeView so narrow 360px viewports never clip overlay copy', () => {
    expect(homeViewRaw).toContain('min-h-[340px] flex-col justify-end');
    expect(homeViewRaw).not.toContain('absolute inset-x-0 bottom-0 p-6');
  });
});
