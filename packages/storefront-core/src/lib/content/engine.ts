/**
 * 内容引擎前台封装（Phase 5/6）
 *
 * - slots + entries SSR / 客户端共用
 * - product_review ↔ 现有评论 UI 适配
 * - 登录后带 Token 补拉 read_login_required 字段
 *
 * 自有站只用这一套；不插外部 JS widget。
 */

import { toBrowserSafeMediaUrl } from '@/lib/comments/config';
import type { CommentItem, CommentStats, CommentsPage } from '@/lib/comments/types';
import {
  fetchContentPage,
  fetchContentSlots,
  fetchContentStats,
  isContentEngineEnabled,
  type ContentAuth,
  type ContentEntry,
  type ContentField,
  type ContentPage,
  type ContentQuery,
  type ContentSectionData,
  type ContentSlot,
} from './client';

export type { ContentSectionData, ContentSlot, ContentPage, ContentField, ContentEntry };

/** 评论有独立 PDP UI，不进通用 ContentSections，避免双渲染 */
export function isReviewSlot(slot: Pick<ContentSlot, 'type' | 'renderer'>): boolean {
  return slot.type === 'product_review' || slot.renderer === 'review_list';
}

export function excludeReviewSlots(slots: ContentSlot[]): ContentSlot[] {
  return slots.filter((slot) => !isReviewSlot(slot));
}

export function contentEntryToComment(item: ContentEntry): CommentItem {
  const data = item.data ?? {};
  const media = Array.isArray(data.media)
    ? (data.media as string[]).map((url) => toBrowserSafeMediaUrl(url))
    : [];
  return {
    id: item.id,
    product_id: '',
    user_id: item.author?.id ?? '',
    rating: Number(data.rating) || 0,
    content: String(data.content ?? ''),
    media_links: media,
    likes: item.likes ?? (Number(data.likes) || 0),
    date_created: item.created_at,
    product_sku: item.productSku ?? undefined,
    user_email: item.author?.name ?? (typeof data.user_name === 'string' ? data.user_name : undefined),
  };
}

export function contentPageToCommentsPage(page: ContentPage): CommentsPage {
  return {
    items: page.entries.map(contentEntryToComment),
    total: page.total,
    page: page.page,
    pageSize: page.pageSize,
    totalPages: page.totalPages,
  };
}

export function contentStatsToCommentStats(
  sku: string,
  stats: ContentPage['stats'] | null | undefined,
): CommentStats {
  return {
    sku,
    avgRating: Number(stats?.avg_rating) || 0,
    count: Number(stats?.count) || 0,
  };
}

export async function fetchProductReviewPage(
  query: ContentQuery,
  auth?: ContentAuth,
): Promise<CommentsPage> {
  const page = await fetchContentPage('product_review', query, auth);
  return contentPageToCommentsPage(page);
}

export async function fetchProductReviewStatsBatch(
  channel: string | null | undefined,
  skus: string[],
  auth?: ContentAuth,
): Promise<CommentStats[]> {
  const unique = [...new Set(skus.map((s) => s.trim()).filter(Boolean))];
  if (!unique.length) return [];

  const rows = await Promise.all(
    unique.map(async (sku) => {
      try {
        const res = await fetchContentStats(
          'product_review',
          { channel, productSku: sku, page: 1, pageSize: 1 },
          auth,
        );
        return contentStatsToCommentStats(sku, res.stats);
      } catch {
        return { sku, avgRating: 0, count: 0 };
      }
    }),
  );
  return rows;
}

export interface LoadContentSectionsInput {
  scope?: 'product' | 'category' | 'global';
  productSku?: string | null;
  target?: string | null;
  channel?: string | null;
  locale?: string | null;
  /** 产品页默认排除评论（走独立评论组件） */
  includeReviews?: boolean;
  pageSize?: number;
  auth?: ContentAuth;
}

/** SSR / 客户端共用的内容位加载 */
export async function loadContentSections({
  scope = 'product',
  productSku = null,
  target = null,
  channel = null,
  locale = null,
  includeReviews = false,
  pageSize = 20,
  auth,
}: LoadContentSectionsInput): Promise<ContentSectionData[]> {
  if (!isContentEngineEnabled()) return [];
  if (scope === 'product' && !productSku) return [];

  const slots = await fetchContentSlots({ scope, productSku, target });
  const usable = includeReviews ? slots : excludeReviewSlots(slots);

  const pages = await Promise.all(
    usable.map(async (slot) => {
      try {
        const page = await fetchContentPage(
          slot.type,
          {
            channel,
            productSku: scope === 'product' ? productSku : null,
            siteWide: scope !== 'product',
            locale,
            pageSize,
          },
          auth,
        );
        return page.entries.length ? { slot, page } : null;
      } catch {
        return null;
      }
    }),
  );

  return pages
    .filter((item): item is ContentSectionData => Boolean(item))
    .sort((a, b) => a.slot.position - b.slot.position);
}

/** 登录后用同一查询再拉一遍（补 read_login_required） */
export async function refetchSectionsWithAuth(
  sections: ContentSectionData[],
  query: Pick<LoadContentSectionsInput, 'channel' | 'locale' | 'productSku' | 'scope'>,
  auth: ContentAuth,
): Promise<ContentSectionData[]> {
  if (!auth.accessToken || !sections.length) return sections;

  const scope = query.scope || 'product';
  const refreshed = await Promise.all(
    sections.map(async (section) => {
      try {
        const page = await fetchContentPage(
          section.slot.type,
          {
            channel: query.channel,
            productSku: scope === 'product' ? query.productSku : null,
            siteWide: scope !== 'product',
            locale: query.locale,
            pageSize: section.page.pageSize || 20,
            page: section.page.page || 1,
          },
          auth,
        );
        return { slot: section.slot, page };
      } catch {
        return section;
      }
    }),
  );
  return refreshed;
}

export function fieldKeys(fields: ContentField[] | undefined): string[] {
  return (fields || []).map((f) => f.key);
}
