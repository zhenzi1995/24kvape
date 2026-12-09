import {
  COMMENTS_BROWSER_API_BASE,
  getCommentsApiUrl,
  getCommentsChannelSlug,
} from '@/lib/comments/config';
import { fetchWithTimeout } from '@/lib/runtime/fetch-timeout';
import type {
  CommentAiSummary,
  CommentItem,
  CommentsPage,
  CommentStats,
  SubmitCommentInput,
} from '@/lib/comments/types';
import type { ChannelSlug } from '@/config/store.config';
import { STORE_CHANNELS } from '@/config/store.config';

const LIKE_CHANNEL_CANDIDATES: ChannelSlug[] = Object.keys(
  STORE_CHANNELS,
) as ChannelSlug[];

const COMMENTS_FETCH_TIMEOUT_MS = 3_000;

/** 静态站无 BFF 时，仅当仍配置了 NEXT_PUBLIC_COMMENTS_API_URL 才回退直连 */
async function maybeStaticUpstreamFallback(
  url: string,
  init: RequestInit | undefined,
  res: Response,
  timeoutMs: number,
): Promise<Response> {
  if (typeof window === 'undefined') return res;
  if (!url.startsWith(COMMENTS_BROWSER_API_BASE)) return res;
  if (res.status !== 404 && res.status !== 405) return res;
  const upstream = process.env.NEXT_PUBLIC_COMMENTS_API_URL?.trim()?.replace(/\/$/, '');
  if (!upstream) return res;
  const rest = url.slice(COMMENTS_BROWSER_API_BASE.length);
  return fetchWithTimeout(`${upstream}${rest}`, init, timeoutMs);
}

export async function commentsFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs = COMMENTS_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const res = await fetchWithTimeout(input, init, timeoutMs);
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : '';
  return maybeStaticUpstreamFallback(url, init, res, timeoutMs);
}

export async function parseJson<T>(res: Response): Promise<T> {
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(body.error ?? `Comments API ${res.status}`);
  }
  return body;
}

type CommentsPageOptions = { page?: number; pageSize?: number; lang?: string };

async function requestCommentsPage(
  channelSlug: ChannelSlug | string,
  options: CommentsPageOptions | undefined,
  extra: Record<string, string> = {},
): Promise<CommentsPage> {
  const params = new URLSearchParams({
    channelSlug: getCommentsChannelSlug(channelSlug),
    ...extra,
    page: String(options?.page ?? 1),
    pageSize: String(options?.pageSize ?? 20),
    sortBy: 'date_created',
    sortOrder: 'desc',
  });
  if (options?.lang) params.set('lang', options.lang);
  const res = await commentsFetch(`${getCommentsApiUrl()}/comments?${params}`, {
    cache: 'no-store',
  });
  return parseJson<CommentsPage>(res);
}

export function fetchProductComments(
  channelSlug: ChannelSlug | string,
  productSku: string,
  options?: CommentsPageOptions,
): Promise<CommentsPage> {
  return requestCommentsPage(channelSlug, options, { productSku });
}

/** 按渠道拉最近评论（不绑单个 SKU，给首页评论墙用） */
export function fetchChannelComments(
  channelSlug: ChannelSlug | string,
  options?: CommentsPageOptions,
): Promise<CommentsPage> {
  return requestCommentsPage(channelSlug, options);
}

export async function fetchCommentStats(
  channelSlug: ChannelSlug | string,
  skus: string[],
  lang?: string,
): Promise<CommentStats[]> {
  const res = await commentsFetch(`${getCommentsApiUrl()}/comments/stats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channelSlug: getCommentsChannelSlug(channelSlug),
      skus,
      ...(lang ? { lang } : {}),
    }),
    next: { revalidate: 120 },
  });
  return parseJson<CommentStats[]>(res);
}

export async function fetchAiSummaries(
  skus: string[],
  lang?: string,
): Promise<CommentAiSummary[]> {
  const res = await commentsFetch(`${getCommentsApiUrl()}/comments/ai-summaries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skus, ...(lang ? { lang } : {}) }),
    next: { revalidate: 300 },
  });
  return parseJson<CommentAiSummary[]>(res);
}

export async function submitCommentDirect(
  logtoAccessToken: string,
  channelSlug: ChannelSlug | string,
  input: SubmitCommentInput,
): Promise<CommentItem> {
  const res = await commentsFetch(`${getCommentsApiUrl()}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${logtoAccessToken}`,
    },
    body: JSON.stringify({
      channelSlug: getCommentsChannelSlug(channelSlug),
      productSku: input.productSku,
      rating: input.rating,
      content: input.content,
      mediaLinks: input.mediaLinks ?? [],
    }),
  });
  return parseJson<CommentItem>(res);
}

export async function likeComment(
  channelSlug: ChannelSlug | string,
  commentId: string,
  action: 'like' | 'unlike',
): Promise<{ id: string; likes: number }> {
  const res = await commentsFetch(`${getCommentsApiUrl()}/comments/like`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channelSlug: getCommentsChannelSlug(channelSlug),
      commentId,
      action,
    }),
    cache: 'no-store',
  });
  return parseJson<{ id: string; likes: number }>(res);
}

/** 评论列表跨渠道汇总，点赞需在各渠道表中查找 */
export async function likeCommentAnyChannel(
  commentId: string,
  action: 'like' | 'unlike',
): Promise<{ id: string; likes: number }> {
  let lastError: Error | null = null;
  for (const channelSlug of LIKE_CHANNEL_CANDIDATES) {
    try {
      return await likeComment(channelSlug, commentId, action);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError ?? new Error('Comment not found');
}
