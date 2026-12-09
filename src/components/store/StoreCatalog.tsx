'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { ProductListItem } from '@/lib/saleor/types';
import {
  ProductReviewStatsProvider,
  type InitialReviewStat,
} from '@/contexts/ProductReviewStatsContext';
import { getProductSku } from '@/lib/comments/product-sku';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { useLiveWarehouseProductList } from '@/hooks/useLiveWarehouseStock';
import { HomeDealsStrip } from '@/components/home/HomeDealsStrip';
import { ProductCard } from '@/components/home/ProductCard';
import { StoreTrustBar } from '@/components/store/StoreTrustBar';
import { matchFakeDeal } from '@/lib/catalog/fake-deals';
import { MoreButton } from '@/components/ui/MoreButton';
import { HOME_PRODUCT_PAGE_SIZE } from '@/config/pagination.config';
import { savePdpBrowseNav } from '@/lib/catalog/pdp-browse-nav';
import { CatTabIconSort, CatTabIconSpark, catTabIconForSlug } from '@/components/home/CatTabIcons';
import {
  sortProductGridItems,
  type ProductGridSortBy,
} from '@/lib/catalog/product-grid-sort';
import '@/styles/store-catalog.css';

const PAGE_SIZE = HOME_PRODUCT_PAGE_SIZE;

interface CategoryOption {
  slug: string;
  name: string;
}

function collectCategories(products: ProductListItem[]): CategoryOption[] {
  const map = new Map<string, CategoryOption>();
  for (const product of products) {
    const category = product.category;
    if (!category?.slug) continue;
    if (map.has(category.slug)) continue;
    map.set(category.slug, { slug: category.slug, name: category.name });
  }
  return [...map.values()];
}

interface StoreCatalogProps {
  productsByFilter: Record<string, ProductListItem[]>;
  initialReviewStats: InitialReviewStat[];
}

export function StoreCatalog({
  productsByFilter,
  initialReviewStats,
}: StoreCatalogProps) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const { channelSlug, languageCode } = useLocale();
  const ops = useStorefrontOps();
  const [categorySlug, setCategorySlug] = useState('all');
  const [sortBy, setSortBy] = useState<ProductGridSortBy>('default');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const bakedAll = productsByFilter.all ?? [];
  const allProducts = useLiveWarehouseProductList(bakedAll, channelSlug);

  const reviewMap = useMemo(() => {
    const map = new Map<string, InitialReviewStat>();
    for (const stat of initialReviewStats) map.set(stat.sku, stat);
    return map;
  }, [initialReviewStats]);

  const categories = useMemo(() => collectCategories(allProducts), [allProducts]);

  const filtered = useMemo(() => {
    const base =
      categorySlug === 'all'
        ? allProducts
        : allProducts.filter((product) => product.category?.slug === categorySlug);
    return sortProductGridItems(base, sortBy, 'recommended', reviewMap);
  }, [allProducts, categorySlug, sortBy, reviewMap]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [categorySlug, sortBy]);

  const dealProducts = useMemo(
    () => filtered.filter((product) => matchFakeDeal(ops.deals, channelSlug, product)),
    [filtered, ops.deals, channelSlug],
  );
  const regularProducts = useMemo(
    () => filtered.filter((product) => !matchFakeDeal(ops.deals, channelSlug, product)),
    [filtered, ops.deals, channelSlug],
  );

  useEffect(() => {
    savePdpBrowseNav('/shop', [...dealProducts, ...regularProducts]);
  }, [dealProducts, regularProducts]);

  const visible = regularProducts.slice(0, visibleCount);
  const hasMore = visibleCount < regularProducts.length;
  const reviewSkus = useMemo(
    () => [...dealProducts, ...regularProducts].map((product) => getProductSku(product)),
    [dealProducts, regularProducts],
  );

  const sortOptions: { value: ProductGridSortBy; label: string }[] = [
    { value: 'default', label: t('home.sortDefault') },
    { value: 'rating', label: t('home.sortTopRated') },
    { value: 'reviews', label: t('home.sortReviews') },
    { value: 'price-asc', label: t('home.sortPriceAsc') },
    { value: 'price-desc', label: t('home.sortPriceDesc') },
  ];

  return (
    <ProductReviewStatsProvider skus={reviewSkus} initialStats={initialReviewStats}>
      <div className="store-catalog">
        <StoreTrustBar />
        {dealProducts.length > 0 ? (
          <HomeDealsStrip products={dealProducts} ops={ops} lang={languageCode} />
        ) : null}
        <div className="store-filters">
          <div className="cat-tabs-wrap">
            <div className="cat-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                className={`cat-tab${categorySlug === 'all' ? ' active' : ''}`}
                aria-selected={categorySlug === 'all'}
                onClick={() => setCategorySlug('all')}
              >
                <CatTabIconSpark />
                {t('home.tab.recommend')}
              </button>
              {categories.map((category) => (
                <button
                  key={category.slug}
                  type="button"
                  role="tab"
                  className={`cat-tab${categorySlug === category.slug ? ' active' : ''}`}
                  aria-selected={categorySlug === category.slug}
                  onClick={() => setCategorySlug(category.slug)}
                >
                  {catTabIconForSlug(category.slug)}
                  {category.name}
                </button>
              ))}
              <label className="cat-sort">
                <span className="sr-only">{t('home.sortLabel')}</span>
                <span className="cat-sort-inner">
                  <CatTabIconSort />
                  <select
                    className="cat-sort-select"
                    value={sortBy}
                    aria-label={t('home.sortLabel')}
                    onChange={(event) => setSortBy(event.target.value as ProductGridSortBy)}
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="store-main">
          {dealProducts.length === 0 && visible.length === 0 ? (
            <div className="store-empty">
              <p>{t('store.empty')}</p>
              <Link href={lp('/')} className="store-empty-link">
                {t('store.backHome')}
              </Link>
            </div>
          ) : visible.length > 0 ? (
            <>
              <div className="store-grid">
                {visible.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    ops={ops}
                    imagePriority={index < 4}
                  />
                ))}
              </div>
              {hasMore ? (
                <div className="store-more">
                  <MoreButton
                    label={t('home.viewMore')}
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  />
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </ProductReviewStatsProvider>
  );
}
