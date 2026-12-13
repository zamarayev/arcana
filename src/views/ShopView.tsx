import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { PRODUCT_CATEGORIES, SHOP_PRODUCTS } from '../data/shop';
import type { Locale, ProductCategorySlug } from '../domain/types';
import { pickLocalized, UI_COPY } from '../i18n/translations';

interface ShopViewProps {
  locale: Locale;
}

export const ShopView: React.FC<ShopViewProps> = ({ locale }) => {
  const t = UI_COPY[locale];
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategorySlug>('all');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHOP_PRODUCTS.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        pickLocalized(p.name, locale).toLowerCase().includes(q) ||
        pickLocalized(p.description, locale).toLowerCase().includes(q) ||
        pickLocalized(p.sellerName, locale).toLowerCase().includes(q)
      );
    });
  }, [search, selectedCategory, locale]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
          {t.shop.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#C9C5D0]">{t.shop.subtitle}</p>
      </div>

      {/* Category & search filters */}
      <div className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#AAA5B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.shop.searchPlaceholder}
            className="w-full rounded-xl border border-[#77718D]/35 bg-[#171923] py-3 pr-4 pl-10 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
              selectedCategory === 'all'
                ? 'bg-[#D2B982] text-[#171923]'
                : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
            }`}
          >
            {t.common.all}
          </button>
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] sm:py-1.5 ${
                selectedCategory === cat.slug
                  ? 'bg-[#D2B982] text-[#171923]'
                  : 'bg-[#303044] text-[#C9C5D0] hover:text-[#F5F1F5]'
              }`}
            >
              {cat.label[locale]}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid — honest demo showcase when external links are pending */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#77718D]/20 bg-[#222438] p-8 text-center text-sm text-[#C9C5D0]">
          {t.common.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredProducts.map((product) => {
            const catLabel =
              PRODUCT_CATEGORIES.find((c) => c.slug === product.category)?.label[locale] ?? '';
            const prodName = pickLocalized(product.name, locale);
            const hasVerifiedUrl = Boolean(product.externalUrl && !product.isDemoItem);
            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#77718D]/25 bg-[#303044]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#171923]">
                  {!brokenImages[product.id] ? (
                    <img
                      src={product.imageUrl}
                      alt={prodName}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#222438] to-[#171923] p-6 text-center">
                      <span className="font-display text-2xl text-[#D2B982]">
                        {prodName}
                      </span>
                    </div>
                  )}
                  {product.isDemoItem && (
                    <span
                      data-testid="shop-demo-badge"
                      className="absolute top-3 left-3 rounded-md border border-[#D2B982]/65 bg-[#171923]/92 px-2.5 py-1 text-xs font-semibold tracking-wide text-[#D2B982] shadow-sm backdrop-blur-sm"
                    >
                      {t.shop.demoBadge}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#C9C5D0]">
                      <span>{catLabel}</span>
                      <span className="font-semibold text-[#D2B982] tabular-nums">
                        {product.priceAmount} {product.currency}
                      </span>
                    </div>
                    <h2 className="font-display mt-2 text-2xl font-semibold text-[#F5F1F5]">
                      {prodName}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#C9C5D0]">
                      {pickLocalized(product.description, locale)}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-[#77718D]/20 pt-4">
                    <div className="text-xs text-[#C9C5D0]">
                      <span className="font-semibold text-[#F5F1F5]">
                        {product.isDemoItem ? t.shop.demoSellerLabel : t.shop.seller}:{' '}
                      </span>
                      {pickLocalized(product.sellerName, locale)} · {pickLocalized(product.sellerLocation, locale)}
                    </div>
                    {hasVerifiedUrl && product.externalUrl ? (
                      <a
                        href={product.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D2B982]/55 bg-[#222438] px-4 py-2.5 text-sm font-medium text-[#D2B982] transition-colors hover:bg-[#D2B982] hover:text-[#171923]"
                      >
                        <span>{pickLocalized(product.contactLabel, locale)}</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : (
                      <p className="rounded-xl border border-[#77718D]/25 bg-[#222438] px-3.5 py-2.5 text-xs leading-relaxed text-[#AAA5B8]">
                        {t.shop.demoShowcaseLabel}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="text-xs text-[#AAA5B8]">{t.shop.externalNotice}</p>
    </div>
  );
};
