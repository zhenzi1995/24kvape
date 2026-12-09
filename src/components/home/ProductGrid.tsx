'use client';

import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { HOME_PRODUCT_PAGE_SIZE, COLLECTION_PAGE_SIZE } from '@/config/pagination.config';
import type { ProductListItem } from '@/lib/saleor/types';
import { ProductCard } from '@/components/home/ProductCard';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { api } from '@/sdk';
import { MoreButton } from '@/components/ui/MoreButton';
import {
  ProductReviewStatsProvider,
  useProductReviewStatsMap,
} from '@/contexts/ProductReviewStatsContext';
import { useLocale } from '@/contexts/LocaleContext';
import { getProductSku } from '@/lib/comments/product-sku';
import type { InitialReviewStat } from '@/contexts/ProductReviewStatsContext';
import { useTranslation } from '@/i18n';
import { savePdpBrowseNav } from '@/lib/catalog/pdp-browse-nav';
import { stripMarketPrefix } from '@/lib/market/market-path';
import {
  sortProductGridItems,
  type ProductGridSortBy,
  type ProductGridSortMode,
} from '@/lib/catalog/product-grid-sort';
import {
  CatTabIconSort,
  CatTabIconSpark,
  catTabIconForSlug,
} from '@/components/home/CatTabIcons';
import type { StorefrontOpsSettings, ExploreHeadSettings } from '@/lib/storefront-ops';
import { enrichProductListWithWarehouseStock } from '@/lib/saleor/warehouse-stock';

export type { ProductGridSortMode };

interface ProductGridProps {
  products: ProductListItem[];
  /** 搜索页等：隐藏探索标题、分类、排序、查看更多；集合页：仅隐藏探索标题与分类 */
  variant?: 'default' | 'compact' | 'collection';
  /** 是否还有下一页（用于「查看更多」） */
  hasMore?: boolean;
  /** 首屏分页游标 */
  initialCursor?: string | null;
  /** 默认排序（价格排序不受影响）；集合页传 top-rated / best-sellers 避免被推荐算法覆盖 */
  defaultSortMode?: ProductGridSortMode;
  /** 覆盖「默认排序」按钮文案（自动集合页传导航标题） */
  defaultSortLabel?: string;
  /** SSR 注入的评论统计，避免首屏重复拉取 */
  initialReviewStats?: InitialReviewStat[];
  /** SSR 注入 Explore 角标/副文案，避免先闪默认再变运营配置 */
  initialExploreHead?: ExploreHeadSettings | null;
  /** SSR 注入运营配置，避免假折扣首屏与水合不一致 */
  initialOps?: StorefrontOpsSettings | null;
}

function ProductGridCards({
  products,
  sortBy,
  sortMode,
  loading,
  visibleLimit,
  ops,
}: {
  products: ProductListItem[];
  sortBy: ProductGridSortBy;
  sortMode: ProductGridSortMode;
  loading: boolean;
  visibleLimit?: number;
  ops: StorefrontOpsSettings;
}) {
  const reviewStats = useProductReviewStatsMap();

  const displayed = useMemo(() => {
    const list = sortProductGridItems(products, sortBy, sortMode, reviewStats);
    if (visibleLimit != null && visibleLimit > 0) {
      return list.slice(0, visibleLimit);
    }
    return list;
  }, [products, sortBy, sortMode, reviewStats, visibleLimit]);

  return (
    <div className="product-grid">
      {displayed.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          imagePriority={false}
          ops={ops}
        />
      ))}
      {loading &&
        Array.from({ length: Math.min(8, HOME_PRODUCT_PAGE_SIZE) }).map((_, i) => (
          <div className="product-card-skeleton" key={`sk-${i}`} aria-hidden="true">
            <div className="sk-img" />
            <div className="sk-line sk-line-title" />
            <div className="sk-line sk-line-sm" />
            <div className="sk-line sk-line-price" />
          </div>
        ))}
    </div>
  );
}

export function ProductGrid({
  products,
  variant = 'default',
  hasMore = false,
  initialCursor = null,
  defaultSortMode = 'recommended',
  defaultSortLabel: defaultSortLabelProp,
  initialReviewStats,
  initialExploreHead = null,
  initialOps = null,
}: ProductGridProps) {
  const { t } = useTranslation();
  const { channelSlug } = useLocale();
  const pathname = usePathname();
  const compact = variant === 'compact';
  const collection = variant === 'collection';
  const hideExploreChrome = compact || collection;

  const [items, setItems] = useState<ProductListItem[]>(products);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [more, setMore] = useState<boolean>(hasMore);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [sortBy, setSortBy] = useState<ProductGridSortBy>('default');
  const [visibleCount, setVisibleCount] = useState(COLLECTION_PAGE_SIZE);
  /** 分类 Tab：按接口拉全部分类商品，不局限首页首屏 */
  const [categoryItems, setCategoryItems] = useState<ProductListItem[]>([]);
  const [categoryCursor, setCategoryCursor] = useState<string | null>(null);
  const [categoryMore, setCategoryMore] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const loadingRef = useRef(false);
  const categoryReqRef = useRef(0);
  /** 首页「For you」现拉 Saleor，避免静态包封面/价格过期 */
  const liveListReqRef = useRef(0);
  // 整个网格只订阅一次运营配置（SSR 注入则不请求），再下发给各卡片
  const ops = useStorefrontOps(initialOps);
  const exploreHead: ExploreHeadSettings | null = ops.explore ?? initialExploreHead;

  useEffect(() => {
    setItems(products);
    setCursor(initialCursor);
    setMore(hasMore);
    setActiveTab('all');
    setSortBy('default');
    setVisibleCount(COLLECTION_PAGE_SIZE);
    setCategoryItems([]);
    setCategoryCursor(null);
    setCategoryMore(false);
    loadingRef.current = false;
  }, [products, initialCursor, hasMore, channelSlug]);

  // 首页探索区：打开后向 Saleor 现拉第一页（分类 Tab / 加载更多本来就是现拉）
  useEffect(() => {
    if (compact || collection) return;
    let cancelled = false;
    const reqId = ++liveListReqRef.current;
    void api.catalog.products({ channel: channelSlug }).then((data) => {
      if (cancelled || !data || liveListReqRef.current !== reqId) return;
      setItems(data.products);
      setCursor(data.endCursor);
      setMore(Boolean(data.hasNextPage));
    });
    return () => {
      cancelled = true;
    };
  }, [channelSlug, compact, collection, products]);

  // 搜索/合集等仍用注入列表：只补库存，不整表替换
  useEffect(() => {
    if (!compact && !collection) return;
    if (products.length === 0) return;
    let cancelled = false;
    void enrichProductListWithWarehouseStock(products, channelSlug).then(
      (next) => {
        if (cancelled) return;
        const byId = new Map(next.map((p) => [p.id, p]));
        setItems((prev) => prev.map((p) => byId.get(p.id) ?? p));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [products, channelSlug, compact, collection]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setItems(products);
      setCursor(initialCursor);
      setMore(hasMore);
      setActiveTab('all');
      setSortBy('default');
      setVisibleCount(COLLECTION_PAGE_SIZE);
      setCategoryItems([]);
      setCategoryCursor(null);
      setCategoryMore(false);
      loadingRef.current = false;
      if (compact || collection) return;
      const reqId = ++liveListReqRef.current;
      void api.catalog.products({ channel: channelSlug }).then((data) => {
        if (!data || liveListReqRef.current !== reqId) return;
        setItems(data.products);
        setCursor(data.endCursor);
        setMore(Boolean(data.hasNextPage));
      });
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [products, initialCursor, hasMore, channelSlug, compact, collection]);

  // 标签来自已加载商品的真实分类（按首次出现顺序），「For you」=全部
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of items) {
      if (p.category?.slug && !map.has(p.category.slug)) {
        map.set(p.category.slug, p.category.name);
      }
    }
    return [...map.entries()].map(([slug, name]) => ({ slug, name }));
  }, [items]);

  // 点分类 Tab：从 Saleor 按分类拉商品（含分页）
  useEffect(() => {
    if (compact || collection || activeTab === 'all') return;
    const reqId = ++categoryReqRef.current;
    setCategoryLoading(true);
    setCategoryItems([]);
    setCategoryCursor(null);
    setCategoryMore(false);
    void api.catalog
      .products({ channel: channelSlug, category: activeTab })
      .then((data) => {
        if (!data || categoryReqRef.current !== reqId) return;
        setCategoryItems(data.products);
        setCategoryCursor(data.endCursor);
        setCategoryMore(Boolean(data.hasNextPage));
      })
      .finally(() => {
        if (categoryReqRef.current === reqId) setCategoryLoading(false);
      });
  }, [activeTab, channelSlug, compact, collection]);

  const filtered = useMemo(() => {
    if (activeTab === 'all') return items;
    // 分类接口结果优先；加载中若尚无结果，先用本地已加载的同分类兜底
    if (categoryItems.length > 0 || categoryLoading) return categoryItems;
    return items.filter((p) => p.category?.slug === activeTab);
  }, [activeTab, items, categoryItems, categoryLoading]);

  /** 供详情页「上一件 / 下一件」按当前列表顺序翻页 */
  useEffect(() => {
    const listPath = stripMarketPrefix(pathname || '') || '/';
    savePdpBrowseNav(listPath === '/' ? '/' : listPath, filtered);
  }, [filtered, pathname]);

  const collectionVisibleLimit = collection ? visibleCount : undefined;

  // 排序依赖全部已加载商品的评论统计，不能只拉首屏 visibleCount
  const reviewSkus = useMemo(
    () => filtered.map((p) => getProductSku(p)),
    [filtered],
  );

  const hasMoreCollection = collection && visibleCount < filtered.length;
  const showHomeLoadMore =
    !compact &&
    !collection &&
    (activeTab === 'all' ? more : categoryMore);

  function loadMoreCollection() {
    setVisibleCount((count) => count + COLLECTION_PAGE_SIZE);
  }

  useEffect(() => {
    if (collection) setVisibleCount(COLLECTION_PAGE_SIZE);
  }, [sortBy, collection]);

  async function loadMore() {
    if (loadingRef.current) return;
    if (activeTab === 'all') {
      if (!more) return;
    } else if (!categoryMore) {
      return;
    }
    loadingRef.current = true;
    setLoading(true);
    try {
      const isAll = activeTab === 'all';
      const data = await api.catalog.products({
        channel: channelSlug,
        category: isAll ? undefined : activeTab,
        after: (isAll ? cursor : categoryCursor) || undefined,
      });
      if (!data) return; // 失败时按钮保持可点，可重试
      startTransition(() => {
        if (activeTab === 'all') {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...data.products.filter((p) => !seen.has(p.id))];
          });
          setCursor(data.endCursor);
          setMore(Boolean(data.hasNextPage));
        } else {
          setCategoryItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...data.products.filter((p) => !seen.has(p.id))];
          });
          setCategoryCursor(data.endCursor);
          setCategoryMore(Boolean(data.hasNextPage));
        }
      });
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  const defaultSortLabel =
    defaultSortLabelProp ??
    (defaultSortMode === 'top-rated'
      ? t('home.sortTopRated')
      : defaultSortMode === 'best-sellers'
        ? t('home.sortBestSellers')
        : t('home.sortDefault'));

  const sortOptions = useMemo(() => {
    const options: { value: ProductGridSortBy; label: string }[] = [
      { value: 'default', label: defaultSortLabel },
    ];
    if (defaultSortMode === 'recommended') {
      options.push({ value: 'rating', label: t('home.sortTopRated') });
    }
    options.push(
      { value: 'reviews', label: t('home.sortReviews') },
      { value: 'price-asc', label: t('home.sortPriceAsc') },
      { value: 'price-desc', label: t('home.sortPriceDesc') },
    );
    return options;
  }, [defaultSortLabel, defaultSortMode, t]);

  const sortSelect = !compact ? (
    <label className="cat-sort">
      <span className="sr-only">{t('home.sortLabel')}</span>
      <span className="cat-sort-inner">
        <CatTabIconSort />
        <select
          className="cat-sort-select"
          value={sortBy}
          aria-label={t('home.sortLabel')}
          onChange={(e) => setSortBy(e.target.value as ProductGridSortBy)}
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </span>
    </label>
  ) : null;

  const exploreBadge =
    exploreHead != null
      ? exploreHead.badge.trim() || t('home.exploreTopBadge')
      : t('home.exploreTopBadge');

  return (
    <section
      className={`explore${compact || collection ? ' explore-compact' : ''}${collection ? ' explore-collection' : ''}`}
    >
      {!hideExploreChrome && (
        <>
          <div className="explore-head">
            <h2 className="explore-title">
              {exploreBadge ? (
                <span className="explore-hot-flag">{exploreBadge}</span>
              ) : null}
              {t('home.exploreTitle')}
            </h2>
          </div>

          <div className="cat-tabs-wrap">
            <div className="cat-tabs" aria-label={t('home.tab.recommend')}>
              <button
                className={`cat-tab${activeTab === 'all' ? ' active' : ''}`}
                type="button"
                onClick={() => setActiveTab('all')}
              >
                <CatTabIconSpark />
                {t('home.tab.recommend')}
              </button>
              {categories.map((c) => (
                <button
                  key={c.slug}
                  className={`cat-tab${activeTab === c.slug ? ' active' : ''}`}
                  type="button"
                  onClick={() => setActiveTab(c.slug)}
                >
                  {catTabIconForSlug(c.slug)}
                  {c.name}
                </button>
              ))}
              {sortSelect}
            </div>
          </div>
        </>
      )}

      {hideExploreChrome && sortSelect ? (
        <div className="cat-tabs-wrap cat-tabs-wrap--sort-only">
          <div className="cat-tabs">{sortSelect}</div>
        </div>
      ) : null}

      <ProductReviewStatsProvider skus={reviewSkus} initialStats={initialReviewStats}>
        <ProductGridCards
          products={filtered}
          sortBy={sortBy}
          sortMode={defaultSortMode}
          loading={loading || categoryLoading}
          visibleLimit={collectionVisibleLimit}
          ops={ops}
        />
      </ProductReviewStatsProvider>

      {hasMoreCollection && (
        <MoreButton label={t('home.viewMore')} onClick={loadMoreCollection} />
      )}

      {showHomeLoadMore && (
        <MoreButton label={t('home.viewMore')} onClick={loadMore} disabled={loading} />
      )}
    </section>
  );
}
