import { BRAND } from '@/config/brand';

/** Saleor 缩略图代理 URL：…/thumbnail/{id}/{size}/ 或 …/{size}/webp/ */

/** Saleor / media 只预生成这些边长；其它边长（如 96）每次都要回源现生成，并发时会 ERR_EMPTY_RESPONSE */
const SALEOR_THUMB_SIZES = [32, 64, 128, 256, 512, 1024, 2048];

/** 取不小于 width 的标准边长 */
export function saleorThumbEdge(width: number): number {
  return (
    SALEOR_THUMB_SIZES.find((candidate) => candidate >= width) ??
    SALEOR_THUMB_SIZES[SALEOR_THUMB_SIZES.length - 1]!
  );
}

/**
 * 小图展示勿拉 1024/2048 源，避免批量生成超时导致裂图；
 * 边长自动对齐到标准档位。
 */
export function withSaleorThumbnailSize(src: string, width: number): string {
  if (!src) return src;
  const size = saleorThumbEdge(width);
  if (/\/thumbnail\/[^/]+\/\d+\/(?:webp|avif)\/?$/i.test(src)) {
    return src.replace(/\/\d+\/(webp|avif)\/?$/i, `/${size}/$1/`);
  }
  if (/\/thumbnail\/[^/]+\/\d+\/?$/.test(src)) {
    return src.replace(/\/\d+\/?$/, `/${size}/`);
  }
  if (/_thumbnail_\d+/i.test(src)) {
    return src.replace(/_thumbnail_\d+/i, `_thumbnail_${size}`);
  }
  return src;
}

/**
 * Saleor 容器里通常只能配一个 AWS_MEDIA_CUSTOM_DOMAIN。
 * 站群场景：后端仍返回旧站点 / 共享 CDN 的 media 域，
 * 前台按本站 BRAND.mediaHost 改写为 media.{站点域}，对象存储侧给各站绑定同桶自定义域即可。
 *
 * 额外源主机可用 NEXT_PUBLIC_SALEOR_MEDIA_REWRITE_FROM=media.old.com,cdn.x.com
 */

/** 改名前的共享图床域：只用于把历史商品图重写回本站图域，不对外展示 */
const LEGACY_MEDIA_HOSTS = ['media.lynkvape.com'];

function saleorMediaSourceHosts(): Set<string> {
  const hosts = new Set<string>([
    `media.${BRAND.domain}`.toLowerCase(),
    ...LEGACY_MEDIA_HOSTS,
  ]);
  const extra = (process.env.NEXT_PUBLIC_SALEOR_MEDIA_REWRITE_FROM ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  for (const h of extra) hosts.add(h);
  return hosts;
}

function stripMediaPrefix(pathname: string): string {
  return pathname.replace(/^\/media/, '') || '/';
}

function maybeWebpPath(pathname: string): string {
  if (/\.png$/i.test(pathname)) return pathname.replace(/\.png$/i, '.webp');
  return pathname;
}

/**
 * 统一商品图地址，避免本地/部分网络裂图：
 * - lynkadmin.com 缩略图 → 前台 API 域同路径（平台 CDN，与前台品牌无关）
 * - 任意 /media/... 路径 或共享 media CDN → 本站 media.{站点域}
 * - 过大边长压到 displaySize
 */
export function normalizeSaleorMediaUrl(
  src: string,
  displaySize = 512,
): string {
  if (!src?.trim()) return src;
  let url = src.trim();
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    const mediaHost = BRAND.mediaHost.toLowerCase();
    const publicHost = (BRAND.publicHost || BRAND.domain).toLowerCase();

    if (host === 'lynkadmin.com' || host.endsWith('.lynkadmin.com')) {
      if (u.pathname.startsWith('/media/')) {
        u.hostname = mediaHost;
        u.pathname = maybeWebpPath(stripMediaPrefix(u.pathname));
      } else {
        u.hostname = BRAND.domain;
      }
      url = u.toString();
    } else if (
      (host === BRAND.domain ||
        host === `www.${BRAND.domain}` ||
        host === publicHost ||
        host === `www.${publicHost}`) &&
      u.pathname.startsWith('/media/')
    ) {
      u.hostname = mediaHost;
      u.pathname = maybeWebpPath(stripMediaPrefix(u.pathname));
      url = u.toString();
    } else if (saleorMediaSourceHosts().has(host) && host !== mediaHost) {
      u.hostname = mediaHost;
      url = u.toString();
    }
  } catch {
    // 相对路径保持原样
  }
  return withSaleorThumbnailSize(url, displaySize);
}
