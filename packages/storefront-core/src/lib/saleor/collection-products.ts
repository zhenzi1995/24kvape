import {
  isAutoNavCollectionSlug,
  NAV_COLLECTION_SLUGS,
  type NavCollectionSlug,
} from '@/config/store.config';
import { getProductSku } from '@/lib/comments/product-sku';
import { fetchCommentStats } from '@/lib/comments/client';
import { isCommentsApiEnabled } from '@/lib/comments/config';
import { ratingToStars } from '@/lib/comments/format';
import type { CommentStats } from '@/lib/comments/types';
import { isContentEngineEnabled } from '@/lib/content/client';
import { fetchProductReviewStatsBatch } from '@/lib/content/engine';
import { fetchAllProductsCached } from '@/lib/saleor/all-products-cache';
import { fetchAllProducts, fetchCollectionBySlug } from '@/lib/saleor/queries';
import { getProductSoldCountValue } from '@/lib/saleor/product-card-fields';
import {
  filterLocalWarehouseProducts,
  sortProductsByBestSellers,
  sortProductsByTopRated,
} from '@/lib/saleor/product-list-sort';
import type { ProductListItem } from '@/lib/saleor/types';

const STATS_BATCH_SIZE = 50;

export interface NavCollectionReviewStat {
  sku: string;
  count: number;
  avgRating: number;
  stars: number;
}

async function fetchCommentStatsMap(
  channel: string,
  skus: string[],
): Promise<Map<string, CommentStats>> {
  const map = new Map<string, CommentStats>();
  if (!isCommentsApiEnabled() || skus.length === 0) return map;

  const batches: string[][] = [];
  for (let i = 0; i < skus.length; i += STATS_BATCH_SIZE) {
    batches.push(skus.slice(i, i + STATS_BATCH_SIZE));
  }

  const results = await Promise.all(
    batches.map((batch) =>
      (isContentEngineEnabled()
        ? fetchProductReviewStatsBatch(channel, batch)
        : fetchCommentStats(channel, batch)
      ).catch(() => [] as CommentStats[]),
    ),
  );

  for (const stats of results) {
    for (const item of stats) {
      map.set(item.sku, item);
    }
  }

  return map;
}

function skusToReviewStats(
  skus: string[],
  statsMap: Map<string, CommentStats>,
): NavCollectionReviewStat[] {
  const out: NavCollectionReviewStat[] = [];
  for (const sku of skus) {
    const stat = statsMap.get(sku);
    if (!stat || stat.count <= 0) continue;
    out.push({
      sku,
      count: stat.count,
      avgRating: stat.avgRating,
      stars: ratingToStars(stat.avgRating),
    });
  }
  return out;
}

function sortNeedsCommentStats(
  slug: NavCollectionSlug,
  products: ProductListItem[],
): boolean {
  if (slug === NAV_COLLECTION_SLUGS.topRated) return true;

  const pool =
    slug === NAV_COLLECTION_SLUGS.localWarehouse
      ? filterLocalWarehouseProducts(products)
      : products;

  return pool.some((p) => getProductSoldCountValue(p) <= 0);
}

/** 供首页/搜索 SSR 注入评论统计 */
export async function fetchReviewStatsForSkus(
  channel: string,
  skus: string[],
): Promise<NavCollectionReviewStat[]> {
  return skusToReviewStats(skus, await fetchCommentStatsMap(channel, skus));
}

function applyNavCollectionRules(
  slug: string,
  allProducts: ProductListItem[],
  statsMap: Map<string, CommentStats>,
): ProductListItem[] {
  switch (slug) {
    case NAV_COLLECTION_SLUGS.topRated: {
      const rated = allProducts.filter(
        (p) => (statsMap.get(getProductSku(p))?.count ?? 0) > 0,
      );
      return sortProductsByTopRated(
        rated.length > 0 ? rated : allProducts,
        statsMap,
        getProductSku,
      );
    }
    case NAV_COLLECTION_SLUGS.bestSellers:
      return sortProductsByBestSellers(allProducts, statsMap, getProductSku);
    case NAV_COLLECTION_SLUGS.localWarehouse: {
      const local = filterLocalWarehouseProducts(allProducts);
      return sortProductsByBestSellers(local, statsMap, getProductSku);
    }
    default:
      return allProducts;
  }
}

/**
 * 导航集合页商品：三个头部 tab 按规则自动筛选排序；
 * 其余 slug 仍走 Saleor Collection。
 */
export async function resolveNavCollectionProducts(
  slug: string,
  channel: string,
  limit = 48,
): Promise<{
  products: ProductListItem[];
  autoSorted: boolean;
  reviewStats: NavCollectionReviewStat[];
}> {
  if (!isAutoNavCollectionSlug(slug)) {
    const { products } = await fetchCollectionBySlug(slug, channel, limit);
    return { products, autoSorted: false, reviewStats: [] };
  }

  const [cachedAll] = await Promise.all([
    fetchAllProductsCached(channel),
    fetchCollectionBySlug(slug, channel, 1),
  ]);

  // 首次全量列表为空时再直拉，避免畅销/好评落到空的 Saleor 手动集合
  let allProducts = cachedAll;
  if (!allProducts.length) {
    allProducts = await fetchAllProducts(channel).catch(() => []);
  }

  if (!allProducts.length) {
    const { products } = await fetchCollectionBySlug(slug, channel, limit);
    return { products, autoSorted: false, reviewStats: [] };
  }

  const navSlug = slug as NavCollectionSlug;
  const needsStats = sortNeedsCommentStats(navSlug, allProducts);
  const statsMap = needsStats
    ? await fetchCommentStatsMap(channel, allProducts.map(getProductSku))
    : new Map<string, CommentStats>();

  let products = applyNavCollectionRules(navSlug, allProducts, statsMap);

  // 本地仓：无 metadata 标记时回退 Saleor 手动集合
  if (
    slug === NAV_COLLECTION_SLUGS.localWarehouse &&
    products.length === 0
  ) {
    const fallback = await fetchCollectionBySlug(slug, channel, limit);
    return { products: fallback.products, autoSorted: false, reviewStats: [] };
  }

  products = products.slice(0, limit);

  // 排序可跳过全量 stats，但卡片展示仍需首屏 SKU 的评论数
  let statsForDisplay = statsMap;
  if (statsForDisplay.size === 0 && products.length > 0) {
    statsForDisplay = await fetchCommentStatsMap(
      channel,
      products.map(getProductSku),
    );
  }

  return {
    products,
    autoSorted: true,
    reviewStats: skusToReviewStats(products.map(getProductSku), statsForDisplay),
  };
}
