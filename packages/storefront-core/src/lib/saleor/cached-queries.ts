import { unstable_cache } from 'next/cache';
import { DEFAULT_CHANNEL_SLUG, isAutoNavCollectionSlug } from '@/config/store.config';
import { COLLECTION_MAX_PRODUCTS } from '@/config/pagination.config';
import { getProductSku } from '@/lib/comments/product-sku';
import { fetchSingleChannelAllProductsCached } from '@/lib/saleor/all-products-cache';
import {
  resolveNavCollectionProducts,
  fetchReviewStatsForSkus,
  type NavCollectionReviewStat,
} from '@/lib/saleor/collection-products';
import {
  fetchAggregatedProductsPage,
  fetchProductBySlugAcrossChannels,
  isGlobalAggregateChannel,
  searchProductsAcrossChannels,
} from '@/lib/saleor/global-products';
import {
  fetchCollectionBySlug,
  fetchProducts,
  searchProducts,
} from '@/lib/saleor/queries';
import type { Product, ProductListItem } from '@/lib/saleor/types';
import type { SaleorCollection } from '@/lib/saleor/queries';

const SALEOR_REVALIDATE_SECONDS = 300;

/** 空结果标记：用来阻止 unstable_cache 把「上游抖动返回的空列表」缓存 5 分钟 */
class EmptyResult<T> extends Error {
  constructor(readonly value: T) {
    super('empty result (not cached)');
  }
}

/**
 * unstable_cache，但空结果不进缓存：
 * Saleor 偶发 502 时 queries 会吞掉错误返回空列表，如果也被缓存，页面会白白空 5 分钟。
 */
async function cacheUnlessEmpty<T>(
  load: () => Promise<T>,
  keyParts: string[],
  options: { revalidate: number; tags: string[] },
  isEmpty: (value: T) => boolean,
): Promise<T> {
  const loadOrThrow = async () => {
    const value = await load();
    if (isEmpty(value)) throw new EmptyResult(value);
    return value;
  };
  try {
    return await unstable_cache(loadOrThrow, keyParts, options)();
  } catch (err) {
    if (err instanceof EmptyResult) return err.value as T;
    throw err;
  }
}

export async function fetchProductsCached(
  first = 12,
  after?: string,
  channel?: string,
): Promise<{ products: ProductListItem[]; hasNextPage: boolean; endCursor?: string }> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  const isGlobal = isGlobalAggregateChannel(ch);
  return cacheUnlessEmpty(
    () =>
      isGlobal
        ? fetchAggregatedProductsPage(first, after, fetchSingleChannelAllProductsCached)
        : fetchProducts(first, after, ch),
    isGlobal
      ? ['saleor-products-merged-v2', String(first), after ?? '']
      : ['saleor-products-v2', ch, String(first), after ?? ''],
    {
      revalidate: SALEOR_REVALIDATE_SECONDS,
      tags: isGlobal
        ? ['saleor-products-merged', `saleor-products-${ch}`]
        : [`saleor-products-${ch}`],
    },
    (page) => page.products.length === 0,
  );
}

export async function searchProductsCached(
  query: string,
  first = 24,
  channel?: string,
): Promise<ProductListItem[]> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  const term = query.trim().toLowerCase();
  if (!term) return [];

  if (isGlobalAggregateChannel(ch)) {
    return unstable_cache(
      () => searchProductsAcrossChannels(query, first),
      ['saleor-search-merged-v1', term, String(first)],
      {
        revalidate: SALEOR_REVALIDATE_SECONDS,
        tags: ['saleor-search-merged', `saleor-search-${ch}`],
      },
    )();
  }

  return unstable_cache(
    () => searchProducts(query, first, ch),
    ['saleor-search', ch, term, String(first)],
    { revalidate: SALEOR_REVALIDATE_SECONDS, tags: [`saleor-search-${ch}`] },
  )();
}

export async function fetchProductBySlugResolvedCached(
  slug: string,
  channel?: string,
  languageCode: string = 'en',
): Promise<{ product: Product | null; resolvedChannel: string }> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  const lang = languageCode || 'en';
  return unstable_cache(
    () => fetchProductBySlugAcrossChannels(slug, ch, lang),
    ['saleor-product-resolved-v3', ch, slug, lang],
    { revalidate: 300, tags: [`saleor-product-${ch}-${slug}`] },
  )();
}

export async function fetchProductBySlugCached(
  slug: string,
  channel?: string,
  languageCode: string = 'en',
): Promise<Product | null> {
  const { product } = await fetchProductBySlugResolvedCached(
    slug,
    channel,
    languageCode,
  );
  return product;
}

export async function fetchCollectionBySlugCached(
  slug: string,
  channel?: string,
  first = 24,
): Promise<{ collection: SaleorCollection | null; products: ProductListItem[] }> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  return cacheUnlessEmpty(
    () => fetchCollectionBySlug(slug, ch, first),
    ['saleor-collection-v2', ch, slug, String(first)],
    { revalidate: SALEOR_REVALIDATE_SECONDS, tags: [`saleor-collection-${ch}-${slug}`] },
    (result) => result.collection === null && result.products.length === 0,
  );
}

/** 导航集合：自动规则排序 + Saleor 集合元信息（缓存不含 limit，避免 metadata 与正文重复计算） */
export async function resolveNavCollectionProductsCached(
  slug: string,
  channel?: string,
  limit = 48,
): Promise<{
  collection: SaleorCollection | null;
  products: ProductListItem[];
  autoSorted: boolean;
  reviewStats: NavCollectionReviewStat[];
}> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;

  const load = async () => {
    const resolved = await resolveNavCollectionProducts(
      slug,
      ch,
      COLLECTION_MAX_PRODUCTS,
    );
    const { collection } = await fetchCollectionBySlug(slug, ch, 1);
    return {
      collection,
      products: resolved.products,
      autoSorted: resolved.autoSorted,
      reviewStats: resolved.reviewStats,
    };
  };

  let cached = await unstable_cache(load, ['nav-collection-products-v3', ch, slug], {
    revalidate: SALEOR_REVALIDATE_SECONDS,
    tags: [`nav-collection-products-${ch}-${slug}`],
  })();

  // 自动导航集合若缓存了空列表（常见于全量商品首次失败），绕过缓存重拉
  if (cached.products.length === 0 && isAutoNavCollectionSlug(slug)) {
    cached = await load();
  }

  const products = cached.products.slice(0, limit);
  const skuSet = new Set(products.map(getProductSku));

  return {
    ...cached,
    products,
    reviewStats: cached.reviewStats.filter((row) => skuSet.has(row.sku)),
  };
}

/** 首屏 SKU 评论统计（首页/搜索 SSR 注入） */
export async function fetchReviewStatsForSkusCached(
  channel: string,
  skus: string[],
): Promise<NavCollectionReviewStat[]> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  const unique = [...new Set(skus.filter(Boolean))].sort();
  if (!unique.length) return [];

  return unstable_cache(
    () => fetchReviewStatsForSkus(ch, unique),
    ['review-stats', ch, unique.join(',')],
    {
      revalidate: 60,
      tags: [`review-stats-${ch}`],
    },
  )();
}
