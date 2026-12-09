import type { ProductListItem } from '@/lib/saleor/types';
import type { ProductReviewStat } from '@/contexts/ProductReviewStatsContext';
import type { CommentStats } from '@/lib/comments/types';
import { ratingToStars } from '@/lib/comments/format';
import { getListCardSoldCount } from '@/lib/catalog/product-list-card-display';
import {
  getProductSoldCountValue,
  isLocalWarehouseProduct,
} from '@/lib/saleor/product-card-fields';

export interface ReviewScoreInput {
  count: number;
  avgRating?: number;
  stars?: number;
}

function displayStars(stat?: ReviewScoreInput): number {
  if (!stat || stat.count <= 0) return 0;
  if (stat.stars != null) return stat.stars;
  return stat.avgRating ? ratingToStars(stat.avgRating) : 0;
}

/** 与卡片星级一致：先比显示星数，再比平均分，最后比评论数 */
function reviewScore(stat?: ReviewScoreInput): number {
  if (!stat || stat.count <= 0) return 0;
  const stars = displayStars(stat);
  const avg = stat.avgRating ?? stars * 2;
  return stars * 1_000_000 + avg * 1_000 + stat.count;
}

function bestSellerScore(
  product: ProductListItem,
  stat?: ReviewScoreInput,
): number {
  const metaSold = getProductSoldCountValue(product);
  if (metaSold > 0) return metaSold;
  const reviewCount = stat?.count ?? 0;
  return getListCardSoldCount(product.id, reviewCount);
}

function recommendedScore(
  product: ProductListItem,
  reviewStat?: ProductReviewStat,
): number {
  const sold = getListCardSoldCount(product.id, reviewStat?.count ?? 0);
  const reviewCount = reviewStat?.count ?? 0;
  const reviewStars = reviewStat?.stars ?? 0;
  return sold + reviewCount * 10 + reviewStars * 5;
}

/** 推荐排序：销量 + 评论数 + 评分加权 */
export function sortProductsRecommended(
  products: ProductListItem[],
  reviewStats: Map<string, ProductReviewStat>,
  getSku: (product: ProductListItem) => string,
): ProductListItem[] {
  return [...products].sort((a, b) => {
    const scoreA = recommendedScore(a, reviewStats.get(getSku(a)));
    const scoreB = recommendedScore(b, reviewStats.get(getSku(b)));
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });
}

/** 高评：按评论平均分 + 评论数排序 */
export function sortProductsByTopRated(
  products: ProductListItem[],
  stats: Map<string, CommentStats>,
  getSku: (product: ProductListItem) => string,
): ProductListItem[] {
  return [...products].sort((a, b) => {
    const scoreA = reviewScore(stats.get(getSku(a)));
    const scoreB = reviewScore(stats.get(getSku(b)));
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });
}

/** 评论数：按评论条数降序，同数量再比评分 */
export function sortProductsByReviewCount(
  products: ProductListItem[],
  stats: Map<string, CommentStats>,
  getSku: (product: ProductListItem) => string,
): ProductListItem[] {
  return [...products].sort((a, b) => {
    const statA = stats.get(getSku(a));
    const statB = stats.get(getSku(b));
    const countA = statA?.count ?? 0;
    const countB = statB?.count ?? 0;
    if (countB !== countA) return countB - countA;
    const scoreA = reviewScore(statA);
    const scoreB = reviewScore(statB);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });
}

/** 畅销：metadata sold_count 优先，否则用评论数推算热度 */
export function sortProductsByBestSellers(
  products: ProductListItem[],
  stats: Map<string, CommentStats>,
  getSku: (product: ProductListItem) => string,
): ProductListItem[] {
  return [...products].sort((a, b) => {
    const scoreA = bestSellerScore(a, stats.get(getSku(a)));
    const scoreB = bestSellerScore(b, stats.get(getSku(b)));
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });
}

/** 本地仓：筛选 delivery_tag / trust_tags 标记为 local 的商品 */
export function filterLocalWarehouseProducts(
  products: ProductListItem[],
): ProductListItem[] {
  return products.filter(isLocalWarehouseProduct);
}
