import { ratingToScore, ratingToStars } from '@/lib/comments/format';
import type { CommentAiSummary, CommentStats } from '@/lib/comments/types';

export function buildReviewStatMap(
  skus: string[],
  stats: CommentStats[],
  summaries: Pick<CommentAiSummary, 'sku' | 'summaries'>[],
) {
  const statsMap = new Map(stats.map((row) => [row.sku, row]));
  const aiMap = new Map(summaries.map((row) => [row.sku, row.summaries ?? []]));
  const result = new Map<
    string,
    { count: number; stars: number; avgRating: number; summary: string | null; avgScore: number | null }
  >();

  for (const sku of skus) {
    const stat = statsMap.get(sku);
    if (!stat || stat.count <= 0) continue;
    result.set(sku, {
      count: stat.count,
      stars: ratingToStars(stat.avgRating),
      avgRating: stat.avgRating,
      avgScore: ratingToScore(stat.avgRating),
      summary: (aiMap.get(sku) ?? [])[0] ?? null,
    });
  }

  return result;
}
