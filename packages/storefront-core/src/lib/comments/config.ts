import type { ChannelSlug } from '@/config/store.config';

const DEFAULT_COMMENTS_API_URL = 'https://review.lynkhex.com/public-api';

/** 浏览器同域 BFF，不把 pl 域名打进前端请求 */
export const COMMENTS_BROWSER_API_BASE = '/api/pl';

function resolveCommentsUpstream(): string {
  const url =
    process.env.COMMENTS_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_COMMENTS_API_URL?.trim();
  return url?.replace(/\/$/, '') || DEFAULT_COMMENTS_API_URL;
}

/**
 * 评论 / 内容 public-api 根路径。
 * - 浏览器：同域 `/api/pl`（Node 再转发上游，三方域名不进 Network）
 * - 服务端：直连 COMMENTS_API_URL（可回退 NEXT_PUBLIC_* 兼容旧配置）
 */
export function getCommentsApiUrl(): string {
  if (typeof window !== 'undefined') return COMMENTS_BROWSER_API_BASE;
  return resolveCommentsUpstream();
}

/** 仅服务端 / 静态回退：真实上游，勿在浏览器业务代码里当默认请求地址 */
export function getCommentsUpstreamUrl(): string {
  return resolveCommentsUpstream();
}

/** Directus 站点根（去掉 /public-api），用于 /assets */
export function getCommentsOriginUrl(): string {
  return resolveCommentsUpstream().replace(/\/public-api\/?$/, '');
}

export function isCommentsApiEnabled(): boolean {
  return process.env.COMMENTS_API_ENABLED !== 'false';
}

/** Saleor channel slug → pl 评论系统渠道 slug（可用 COMMENTS_CHANNEL_* 覆盖） */
export function getCommentsChannelSlug(saleorChannel: ChannelSlug | string): string {
  const key = saleorChannel.replace(/-/g, '_').toUpperCase();
  const fromEnv = process.env[`COMMENTS_CHANNEL_${key}`];
  if (fromEnv) return fromEnv;

  if (saleorChannel === 'eu-market') {
    return process.env.COMMENTS_CHANNEL_DE ?? 'de-market';
  }
  return saleorChannel;
}

/**
 * 上传/媒体 URL：Directus `/assets` 一律收成同域 `/api/pl-file/assets/...`（SSR HTML 也不暴露三方）。
 * 其它 CDN 直链原样返回。
 */
export function toBrowserSafeMediaUrl(urlOrId: string): string {
  const raw = String(urlOrId || '').trim();
  if (!raw) return raw;

  if (!/^https?:\/\//i.test(raw)) {
    const id = raw.replace(/^\/+/, '').replace(/^assets\//, '');
    return `/api/pl-file/assets/${id}`;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.pathname.startsWith('/assets/')) {
      return `/api/pl-file${parsed.pathname}${parsed.search}`;
    }
  } catch {
    /* keep */
  }
  return raw;
}
