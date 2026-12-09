import { BRAND } from '@/config/brand';
import { getCommentsApiUrl, isCommentsApiEnabled } from '../comments/config';
import { fetchWithTimeout } from '../runtime/fetch-timeout';

/**
 * 内容引擎（pl /public-api/content）客户端。
 *
 * 评论是第一个类型 product_review；后续 FAQ / 教程 / 法规 / 规格 / 文档
 * 走同一套 slots + entries。
 */

export interface ContentField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  submit?: boolean;
  read?: boolean;
  /** 提交需登录 */
  loginRequired?: boolean;
  /** 读取需登录（匿名响应不含该字段；登录后带 Token 再拉） */
  readLoginRequired?: boolean;
  aiEnabled?: boolean;
  options?: Record<string, unknown>;
}

export interface ContentAuth {
  accessToken?: string | null;
  idToken?: string | null;
}

export interface ContentAuthor {
  kind?: string | null;
  id?: string | null;
  name?: string | null;
  avatar?: string | null;
}

export interface ContentEntry {
  id: string;
  type: string;
  status?: string;
  created_at: string;
  published_at?: string | null;
  publish_at?: string | null;
  channel?: string | null;
  productSku?: string | null;
  locale?: string | null;
  author?: ContentAuthor | null;
  data: Record<string, unknown>;
  likes?: number;
}

export interface ContentStats {
  count: number;
  avg_rating?: number | null;
  rating_scale?: number;
  rating_distribution?: Record<'1' | '2' | '3' | '4' | '5', number>;
  first_review_at?: string | null;
}

export interface ContentPage {
  type: {
    key: string;
    name: string;
    scope?: string;
    renderer?: string;
    settings?: Record<string, unknown>;
  };
  fields: ContentField[];
  entries: ContentEntry[];
  stats: ContentStats;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type ContentSectionData = {
  slot: ContentSlot;
  page: ContentPage;
};

export interface ContentSlot {
  type: string;
  key: string;
  label: string;
  renderer: string;
  position: number;
  displayMode?: string;
  settings?: Record<string, unknown>;
}

export interface ContentQuery {
  site?: string;
  channel?: string | null;
  productSku?: string | null;
  target?: string | null;
  siteWide?: boolean;
  preview?: string | null;
  locale?: string | null;
  lang?: string | null;
  page?: number;
  pageSize?: number;
}

export function isContentEngineEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_CONTENT_ENGINE === '1' && isCommentsApiEnabled()
  );
}

export function getContentSite(): string {
  const fromEnv = process.env.NEXT_PUBLIC_CONTENT_SITE?.trim();
  return fromEnv || BRAND.slug;
}

/**
 * 内容引擎 API 根。
 * - 浏览器：同域 `/api/pl/content`
 * - 服务端：CONTENT_API_URL / NEXT_PUBLIC_CONTENT_API_URL，否则 `{comments}/content`
 */
export function getContentApiBase(): string {
  if (typeof window !== 'undefined') return `${getCommentsApiUrl()}/content`;
  const fromEnv =
    process.env.CONTENT_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_CONTENT_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  return `${getCommentsApiUrl()}/content`;
}

function buildQuery(query: ContentQuery): string {
  const params = new URLSearchParams();
  params.set('site', query.site?.trim() || getContentSite());
  if (query.channel) params.set('channel', query.channel);
  if (query.productSku) params.set('productSku', query.productSku);
  if (query.target) params.set('target', query.target);
  if (query.siteWide) params.set('siteWide', '1');
  if (query.preview) params.set('preview', query.preview);
  if (query.locale) params.set('locale', query.locale);
  if (query.lang) params.set('lang', query.lang);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  return params.toString();
}

function authHeaders(auth?: ContentAuth): HeadersInit | undefined {
  if (!auth?.accessToken) return undefined;
  // 不要用 Authorization：Directus 会先把它当成自己的 token 校验，Logto token 会直接 401。
  return {
    'x-logto-access-token': auth.accessToken,
    ...(auth.idToken ? { 'x-logto-id-token': auth.idToken } : {}),
  };
}

async function parseResponse<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const error = new Error(body.error || `Content API ${res.status}`);
    (error as Error & { status?: number }).status = res.status;
    throw error;
  }
  return body;
}

/** 与评论一致：动态站走 /api/pl；静态无 BFF 时才回退 NEXT_PUBLIC */
async function contentFetch(url: string, init?: RequestInit, timeoutMs = 8000): Promise<Response> {
  let res = await fetchWithTimeout(url, init, timeoutMs);
  if (
    typeof window === 'undefined' ||
    !url.startsWith('/api/pl') ||
    (res.status !== 404 && res.status !== 405)
  ) {
    return res;
  }

  const contentBase = process.env.NEXT_PUBLIC_CONTENT_API_URL?.trim()?.replace(/\/$/, '');
  const commentsBase = process.env.NEXT_PUBLIC_COMMENTS_API_URL?.trim()?.replace(/\/$/, '');
  let target: string | null = null;
  if (url.startsWith('/api/pl/content')) {
    const rest = url.slice('/api/pl/content'.length);
    const base =
      contentBase ||
      (commentsBase ? `${commentsBase}/content` : null);
    if (base) target = `${base}${rest}`;
  } else if (commentsBase) {
    target = `${commentsBase}${url.slice('/api/pl'.length)}`;
  }
  if (!target) return res;
  return fetchWithTimeout(target, init, timeoutMs);
}

export async function fetchContentPage(
  typeKey: string,
  query: ContentQuery = {},
  auth?: ContentAuth,
): Promise<ContentPage> {
  const url = `${getContentApiBase()}/${encodeURIComponent(typeKey)}?${buildQuery(query)}`;
  const res = await contentFetch(url, { cache: 'no-store', headers: authHeaders(auth) });
  return parseResponse<ContentPage>(res);
}

export async function fetchContentStats(
  typeKey: string,
  query: ContentQuery = {},
  auth?: ContentAuth,
): Promise<{ type: ContentPage['type']; stats: ContentStats; total: number }> {
  const url = `${getContentApiBase()}/${encodeURIComponent(typeKey)}/stats?${buildQuery(query)}`;
  const res = await contentFetch(url, { cache: 'no-store', headers: authHeaders(auth) });
  return parseResponse<{ type: ContentPage['type']; stats: ContentStats; total: number }>(res);
}

export async function fetchContentSlots(
  query: Pick<ContentQuery, 'site' | 'productSku' | 'target' | 'page'> & { scope?: string } = {},
): Promise<ContentSlot[]> {
  const params = new URLSearchParams();
  params.set('site', query.site?.trim() || getContentSite());
  params.set('scope', query.scope || 'product');
  if (query.productSku) params.set('productSku', query.productSku);
  if (query.target) params.set('target', query.target);
  const res = await contentFetch(`${getContentApiBase()}/slots?${params.toString()}`, {
    cache: 'no-store',
  });
  return parseResponse<ContentSlot[]>(res);
}

export async function submitContentEntry(
  typeKey: string,
  body: {
    site?: string;
    channel?: string | null;
    productSku?: string | null;
    locale?: string | null;
    data: Record<string, unknown>;
  },
  accessToken: string,
  idToken?: string,
): Promise<{ entry: ContentEntry; type: ContentPage['type']; fields: ContentField[] }> {
  const res = await contentFetch(
    `${getContentApiBase()}/${encodeURIComponent(typeKey)}/entries`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-logto-access-token': accessToken,
        ...(idToken ? { 'x-logto-id-token': idToken } : {}),
      },
      body: JSON.stringify({
        ...body,
        site: body.site?.trim() || getContentSite(),
      }),
      cache: 'no-store',
    },
    12000,
  );
  return parseResponse(res);
}


/** 内容条目点赞（走 content_entries.data.likes） */
export async function likeContentEntry(
  typeKey: string,
  entryId: string,
  action: 'like' | 'unlike' = 'like',
): Promise<{ id: string; likes: number }> {
  const res = await contentFetch(
    `${getContentApiBase()}/${encodeURIComponent(typeKey)}/${encodeURIComponent(entryId)}/like`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
      cache: 'no-store',
    },
  );
  return parseResponse<{ id: string; likes: number }>(res);
}

/** 预览页：token 只能读单条草稿/定时内容 */
export async function fetchContentPreview(token: string): Promise<ContentPage> {
  const params = new URLSearchParams({ token });
  const res = await contentFetch(`${getContentApiBase()}/preview?${params.toString()}`, {
    cache: 'no-store',
  });
  return parseResponse<ContentPage>(res);
}
