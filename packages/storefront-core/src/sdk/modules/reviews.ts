import {
  commentsFetch,
  fetchAiSummaries,
  fetchCommentStats,
  fetchProductComments,
  likeCommentAnyChannel,
  submitCommentDirect,
} from '@/lib/comments/client';
import {
  getCommentsApiUrl,
  getCommentsChannelSlug,
  isCommentsApiEnabled,
  toBrowserSafeMediaUrl,
} from '@/lib/comments/config';
import {
  isContentEngineEnabled,
  likeContentEntry,
  submitContentEntry,
  type ContentAuth,
} from '@/lib/content/client';
import {
  contentEntryToComment,
  contentPageToCommentsPage,
  fetchProductReviewPage,
  fetchProductReviewStatsBatch,
} from '@/lib/content/engine';
import type {
  CommentAiSummary,
  CommentItem,
  CommentsPage,
  CommentStats,
} from '@/lib/comments/types';
import { fetchMyOrders, hasReviewableOrderForProduct } from '@/lib/saleor/account';
import { resolveSaleorToken } from '@/lib/saleor/auth';
import { cacheKeyParts, invalidateShortCacheByPrefix, withShortCache } from '@/lib/runtime/short-cache';
import { ApiError, errorMessage } from '../errors';
import { resolveScope } from '../scope';
import type { AuthTokens, Scope } from '../types';

/**
 * 评论：浏览器走同域 `/api/pl`（BFF 转发 pl），不直连三方域名。
 * NEXT_PUBLIC_CONTENT_ENGINE=1 时读写走 /content/product_review；否则回退 /comments。
 */

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const CACHE_TTL_MS = 60_000;
const SUMMARY_BACKOFF_MS = 5 * 60_000;
let summaryRetryAt = 0;

export const emptyReviewsPage = (page = 1, pageSize = 5): CommentsPage => ({
  items: [],
  total: 0,
  page,
  pageSize,
  totalPages: 0,
});

const uniqueSkus = (skus: string[]) =>
  [...new Set(skus.map((s) => s.trim()).filter(Boolean))].sort();

function assertEnabled() {
  if (!isCommentsApiEnabled()) throw new ApiError('Comments API disabled', 503);
}

function toContentAuth(auth?: AuthTokens | ContentAuth | null): ContentAuth | undefined {
  if (!auth) return undefined;
  const accessToken = 'accessToken' in auth ? auth.accessToken : undefined;
  const idToken = 'idToken' in auth ? auth.idToken : undefined;
  return accessToken ? { accessToken, idToken } : undefined;
}

export const reviews = {
  /** 某商品的评论分页；评论服务不可用时返回空列表 */
  async list(
    params: Scope & {
      sku: string;
      page?: number;
      pageSize?: number;
      /** 登录后传入，可补全 read_login_required 字段 */
      auth?: AuthTokens | ContentAuth | null;
    },
  ): Promise<CommentsPage> {
    const page = Math.max(params.page ?? 1, 1);
    const pageSize = Math.min(Math.max(params.pageSize ?? 5, 1), 100);
    if (!isCommentsApiEnabled() || !params.sku.trim()) return emptyReviewsPage(page, pageSize);

    if (isContentEngineEnabled()) {
      try {
        return await fetchProductReviewPage(
          {
            channel: resolveScope(params).channel,
            productSku: params.sku.trim(),
            page,
            pageSize,
          },
          toContentAuth(params.auth),
        );
      } catch {
        return emptyReviewsPage(page, pageSize);
      }
    }

    try {
      return await fetchProductComments(resolveScope(params).channel, params.sku.trim(), {
        page,
        pageSize,
      });
    } catch {
      return emptyReviewsPage(page, pageSize);
    }
  },

  /** 一批 SKU 的评分统计（商品列表用） */
  async stats(skus: string[], scope: Scope = {}): Promise<CommentStats[]> {
    const list = uniqueSkus(skus);
    if (!isCommentsApiEnabled() || list.length === 0) return [];
    const { channel } = resolveScope(scope);

    try {
      return await withShortCache(
        cacheKeyParts('review-stats', channel, list.join(','), isContentEngineEnabled() ? 'ce' : 'legacy'),
        CACHE_TTL_MS,
        () =>
          isContentEngineEnabled()
            ? fetchProductReviewStatsBatch(channel, list)
            : fetchCommentStats(channel, list),
      );
    } catch {
      return [];
    }
  },

  async summaries(skus: string[], scope: Scope = {}): Promise<CommentAiSummary[] | null> {
    const list = uniqueSkus(skus);
    if (!isCommentsApiEnabled() || list.length === 0 || Date.now() < summaryRetryAt) return [];
    const { lang } = resolveScope(scope);
    try {
      return await withShortCache(cacheKeyParts('review-ai', lang, list.join(',')), CACHE_TTL_MS, () =>
        fetchAiSummaries(list, lang),
      );
    } catch {
      summaryRetryAt = Date.now() + SUMMARY_BACKOFF_MS;
      return null;
    }
  },

  async like(commentId: string, action: 'like' | 'unlike' = 'like'): Promise<{ id: string; likes: number }> {
    assertEnabled();
    if (!commentId.trim()) throw new ApiError('commentId is required', 400);
    try {
      const result = isContentEngineEnabled()
        ? await likeContentEntry('product_review', commentId.trim(), action)
        : await likeCommentAnyChannel(commentId.trim(), action);
      invalidateShortCacheByPrefix('review-');
      return result;
    } catch (error) {
      const message = errorMessage(error, 'Failed to like review');
      throw new ApiError(message, /not found|不存在|404/i.test(message) ? 404 : 502);
    }
  },

  async uploadImage(file: File, auth: AuthTokens): Promise<string> {
    assertEnabled();
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) throw new ApiError('Unsupported file type', 400);
    if (file.size > MAX_IMAGE_BYTES) throw new ApiError('File too large (max 5MB)', 400);

    const form = new FormData();
    form.append('file', file, file.name || 'review.jpg');
    try {
      const res = await commentsFetch(
        `${getCommentsApiUrl()}/comments/upload`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          body: form,
        },
        30_000,
      );
      const json = (await res.json().catch(() => ({}))) as {
        id?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.id) {
        throw new ApiError(json.error ?? `Upload failed ${res.status}`, res.ok ? 502 : res.status);
      }
      // 优先同域资产代理；CDN URL（非 /assets/）可直链
      if (json.url && !/\/assets\//i.test(json.url)) return json.url;
      return toBrowserSafeMediaUrl(json.id);
    } catch (error) {
      throw error instanceof ApiError ? error : new ApiError(errorMessage(error, 'Upload failed'), 502);
    }
  },

  async submit(
    input: { sku: string; rating: number; content: string; mediaLinks?: string[] },
    auth: AuthTokens,
    scope: Scope = {},
  ): Promise<CommentItem> {
    assertEnabled();
    if (!input.sku.trim() || !input.rating || !input.content.trim()) {
      throw new ApiError('Invalid payload', 400);
    }
    if (input.rating < 1 || input.rating > 10) throw new ApiError('Rating must be 1-10', 400);

    if (isContentEngineEnabled()) {
      const { channel, lang } = resolveScope(scope);
      try {
        const res = await submitContentEntry(
          'product_review',
          {
            channel,
            productSku: input.sku.trim(),
            locale: lang,
            data: {
              rating: input.rating,
              content: input.content.trim(),
              media: input.mediaLinks ?? [],
            },
          },
          auth.accessToken,
          auth.idToken,
        );
        invalidateShortCacheByPrefix('review-');
        return contentEntryToComment(res.entry);
      } catch (error) {
        throw new ApiError(errorMessage(error, 'Failed to submit review'), 400);
      }
    }

    try {
      const item = await submitCommentDirect(auth.accessToken, resolveScope(scope).channel, {
        productSku: input.sku.trim(),
        rating: input.rating,
        content: input.content.trim(),
        mediaLinks: input.mediaLinks,
      });
      invalidateShortCacheByPrefix('review-');
      return item;
    } catch (error) {
      throw new ApiError(errorMessage(error, 'Failed to submit review'), 400);
    }
  },

  async mine(auth: AuthTokens, opts: Scope & { page?: number } = {}): Promise<CommentsPage> {
    if (!isCommentsApiEnabled()) return emptyReviewsPage(1, 20);
    const params = new URLSearchParams({
      channelSlug: getCommentsChannelSlug(resolveScope(opts).channel),
      page: String(Math.max(opts.page ?? 1, 1)),
      pageSize: '20',
    });
    try {
      const res = await commentsFetch(`${getCommentsApiUrl()}/comments/mine?${params}`, {
        headers: { Authorization: `Bearer ${auth.accessToken}` },
      });
      const json = (await res.json().catch(() => ({}))) as CommentsPage & { error?: string };
      if (res.ok) return json;
      if (res.status >= 500 || res.status === 404) return emptyReviewsPage(1, 20);
      throw new ApiError(json.error ?? 'Failed to load user reviews', res.status);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      return emptyReviewsPage(1, 20);
    }
  },

  async canReview(target: { slug?: string; name?: string }, auth: AuthTokens): Promise<boolean> {
    if (!target.slug && !target.name) return false;
    try {
      const token = (await resolveSaleorToken(auth.accessToken, auth.idToken))?.token;
      if (!token) return false;
      const orders = await fetchMyOrders(token, 20);
      return hasReviewableOrderForProduct(orders, target);
    } catch {
      return false;
    }
  },
};

export { contentPageToCommentsPage, contentEntryToComment };
