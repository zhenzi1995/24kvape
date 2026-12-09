import type { ProductListItem } from '@/lib/saleor/types';
import { getProductSku } from '@/lib/comments/product-sku';
import type { CommentStats } from '@/lib/comments/types';
import {
  sortProductsByBestSellers,
  sortProductsByReviewCount,
  sortProductsByTopRated,
  sortProductsRecommended,
} from '@/lib/saleor/product-list-sort';
import type { ProductReviewStat } from '@/contexts/ProductReviewStatsContext';

export type ProductGridSortMode =
  | 'recommended'
  | 'top-rated'
  | 'best-sellers'
  | 'preserve';

export type ProductGridSortBy =
  | 'default'
  | 'rating'
  | 'reviews'
  | 'price-asc'
  | 'price-desc';

type ReviewStatLike = { count: number; avgRating: number; stars: number };

function reviewStatsToCommentMap(
  reviewStats: Map<string, ReviewStatLike>,
): Map<string, CommentStats & { stars: number }> {
  const map = new Map<string, CommentStats & { stars: number }>();
  for (const [sku, stat] of reviewStats) {
    if (stat.count > 0) {
      map.set(sku, { sku, count: stat.count, avgRating: stat.avgRating, stars: stat.stars });
    }
  }
  return map;
}

function applyTopRatedSort(
  products: ProductListItem[],
  reviewStats: Map<string, ReviewStatLike>,
): ProductListItem[] {
  if (reviewStats.size === 0) return products;
  return sortProductsByTopRated(
    products,
    reviewStatsToCommentMap(reviewStats),
    getProductSku,
  );
}

function applyDefaultSort(
  products: ProductListItem[],
  sortMode: ProductGridSortMode,
  reviewStats: Map<string, ReviewStatLike>,
): ProductListItem[] {
  if (sortMode === 'preserve') return products;

  const statsMap = reviewStatsToCommentMap(reviewStats);

  switch (sortMode) {
    case 'top-rated':
      if (reviewStats.size === 0) return products;
      return applyTopRatedSort(products, reviewStats);
    case 'best-sellers':
      if (statsMap.size === 0) return products;
      return sortProductsByBestSellers(products, statsMap, getProductSku);
    default:
      return sortProductsRecommended(
        products,
        reviewStats as Map<string, ProductReviewStat>,
        getProductSku,
      );
  }
}

function applyReviewCountSort(
  products: ProductListItem[],
  reviewStats: Map<string, ReviewStatLike>,
): ProductListItem[] {
  const statsMap = reviewStatsToCommentMap(reviewStats);
  if (statsMap.size === 0) return products;
  return sortProductsByReviewCount(products, statsMap, getProductSku);
}

/** 列表页按当前排序控件计算展示顺序 */
export function sortProductGridItems(
  products: ProductListItem[],
  sortBy: ProductGridSortBy,
  sortMode: ProductGridSortMode,
  reviewStats: Map<string, ReviewStatLike>,
): ProductListItem[] {
  if (sortBy === 'price-asc' || sortBy === 'price-desc') {
    const list = [...products];
    list.sort((a, b) => {
      const aPrice = a.pricing?.priceRange?.start?.gross?.amount ?? 0;
      const bPrice = b.pricing?.priceRange?.start?.gross?.amount ?? 0;
      return sortBy === 'price-asc' ? aPrice - bPrice : bPrice - aPrice;
    });
    return list;
  }
  if (sortBy === 'rating') return applyTopRatedSort(products, reviewStats);
  if (sortBy === 'reviews') return applyReviewCountSort(products, reviewStats);
  return applyDefaultSort(products, sortMode, reviewStats);
}
