import { unstable_cache } from 'next/cache';
import { fetchAiSummaries, fetchCommentStats, fetchProductComments } from '@/lib/comments/client';
import { ratingToScore } from '@/lib/comments/format';
import type { CommentsPage } from '@/lib/comments/types';
import type { ChannelSlug, LanguageCode } from '@/config/store.config';
import { REVIEW_PAGE_SIZE } from '@/config/pagination.config';
import { isContentEngineEnabled } from '@/lib/content/client';
import {
  fetchProductReviewPage,
  fetchProductReviewStatsBatch,
} from '@/lib/content/engine';

export interface ProductReviewSeed {
  total: number;
  avgScore: number | null;
  summaries: string[];
  firstPage: CommentsPage;
}

async function loadProductReviewSeed(
  channel: ChannelSlug,
  productSku: string,
  lang: LanguageCode,
  options?: { includeAi?: boolean },
): Promise<ProductReviewSeed | null> {
  const includeAi = options?.includeAi !== false;
  const useContent = isContentEngineEnabled();

  try {
    const [stats, firstPage, aiRows] = await Promise.all([
      useContent
        ? fetchProductReviewStatsBatch(channel, [productSku])
        : fetchCommentStats(channel, [productSku]),
      useContent
        ? fetchProductReviewPage({
            channel,
            productSku,
            page: 1,
            pageSize: REVIEW_PAGE_SIZE,
          })
        : fetchProductComments(channel, productSku, {
            page: 1,
            pageSize: REVIEW_PAGE_SIZE,
          }),
      includeAi
        ? fetchAiSummaries([productSku], lang)
        : Promise.resolve([] as Awaited<ReturnType<typeof fetchAiSummaries>>),
    ]);

    const stat = stats.find((s) => s.sku === productSku);
    const total = stat?.count ?? firstPage.total ?? 0;
    if (total <= 0 && firstPage.items.length === 0) return null;

    const ai = aiRows.find((r) => r.sku === productSku);

    return {
      total,
      avgScore: stat && stat.count > 0 ? ratingToScore(stat.avgRating) : null,
      summaries: ai?.summaries ?? [],
      firstPage,
    };
  } catch {
    return null;
  }
}

/** 详情页 SSR：预取评论统计 + 第一页列表，避免客户端首进空白 */
export async function fetchProductReviewSeed(
  channel: ChannelSlug,
  productSku: string,
  lang: LanguageCode,
  options?: { includeAi?: boolean },
): Promise<ProductReviewSeed | null> {
  if (!productSku) return null;

  const includeAi = options?.includeAi !== false;
  const engine = isContentEngineEnabled() ? 'ce' : 'legacy';

  return unstable_cache(
    () => loadProductReviewSeed(channel, productSku, lang, { includeAi }),
    ['review-seed', engine, channel, productSku, lang, includeAi ? 'ai' : 'no-ai'],
    { revalidate: 60, tags: [`review-seed-${channel}-${productSku}`] },
  )();
}
