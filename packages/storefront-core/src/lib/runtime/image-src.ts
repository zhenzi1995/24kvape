import { BRAND, isBrandHost } from '@/config/brand';
import { normalizeSaleorMediaUrl, saleorThumbEdge } from '@/lib/saleor/thumbnail-url';
/** 纯 URL 拼装（无副作用），供列表卡 / Instant / 预热共用，避免循环依赖 */

/** 腾讯云 COS 自定义域：已带 CDN + webp 缩略图，勿再经新加坡 /_next/image 回源 */
function isCosMediaUrl(src: string): boolean {
  try {
    return new URL(src).hostname.toLowerCase() === BRAND.mediaHost.toLowerCase();
  } catch {
    return false;
  }
}

function shouldBypassNextImageOptimizer(src: string): boolean {
  if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') return true;
  if (process.env.NEXT_IMAGE_UNOPTIMIZED === '1') return true;
  return isCosMediaUrl(src);
}

export const IMAGE_QUALITY = 90;
/**
 * 列表卡展示边长属性用 256（布局/CLS）。
 * 实际 URL：WebP/AVIF 用 512 保视网膜清晰；PNG/JPEG 仍 256（512 PNG 可达 400KB+）。
 */
export const LIST_IMAGE_WIDTH = 256;
/** 现代格式列表图边长（清晰） */
export const LIST_IMAGE_WIDTH_SHARP = 512;
/**
 * 详情主图：展示约 460px，512 足够清晰。
 * 勿用 1024/2048——Saleor 缩略图生成易超时裂图（侧栏 256 能出、主图 1024 不出）。
 */
export const HERO_IMAGE_WIDTH = 512;
/** 详情画廊次要图 */
export const GALLERY_IMAGE_WIDTH = 512;
/** 侧栏缩略图、口味圆点等 UI 小图 */
export const THUMB_IMAGE_WIDTH = 256;

export const LIST_IMAGE_SIZES =
  '(max-width: 560px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw';
export const FLASH_IMAGE_SIZES = '(max-width: 1080px) 50vw, 25vw';

/**
 * 静态站没有 Node 图片优化器：Saleor 缩略图直接取对应边长（Saleor 自己负责缩放与缓存），
 * 其余图片保持原链。
 * 同时兼容：
 *   /thumbnail/{id}/512/          → 改边长
 *   /thumbnail/{id}/512/webp/     → 改边长，保留格式
 *   ..._thumbnail_512.webp        → media COS 文件名里的边长
 */
function staticImageUrl(src: string, width: number): string {
  const size = saleorThumbEdge(width);
  if (/\/thumbnail\/[^/]+\/\d+\/(?:webp|avif)\/?(\?|$)/i.test(src)) {
    return src.replace(
      /\/thumbnail\/([^/]+)\/\d+\/(webp|avif)\/?/i,
      `/thumbnail/$1/${size}/$2/`,
    );
  }
  if (/\/thumbnail\/[^/]+\/\d+\/?(\?|$)/.test(src)) {
    return src.replace(/\/thumbnail\/([^/]+)\/\d+\/?/, `/thumbnail/$1/${size}/`);
  }
  if (/_thumbnail_\d+/i.test(src)) {
    return src.replace(/_thumbnail_\d+/i, `_thumbnail_${size}`);
  }
  return src;
}

export function buildOptimizedImageUrl(
  src: string,
  width = HERO_IMAGE_WIDTH,
  quality = IMAGE_QUALITY,
): string {
  const normalized = normalizeSaleorMediaUrl(src, saleorThumbEdge(width));
  // COS / 静态导出 / 显式关闭优化：直出对象存储 URL（对齐缩略图边长）
  if (shouldBypassNextImageOptimizer(normalized)) {
    return staticImageUrl(normalized, width);
  }
  return `/_next/image?url=${encodeURIComponent(normalized)}&w=${width}&q=${quality}`;
}

/** PNG/JPEG 体积大，列表不拉 512；WebP/AVIF 可以 */
function listThumbEdge(src: string): number {
  if (/\.(png|jpe?g)(\?|#|$)/i.test(src)) return LIST_IMAGE_WIDTH;
  return LIST_IMAGE_WIDTH_SHARP;
}

/** 列表卡优化图 URL（按格式选 256 / 512） */
export function listImageSrc(src: string): string {
  return buildOptimizedImageUrl(src, listThumbEdge(src));
}

/** 列表图失败时回退：512→256→原链 */
export function listImageFallbackSrcs(src: string): string[] {
  const primary = listImageSrc(src);
  const mid = buildOptimizedImageUrl(src, LIST_IMAGE_WIDTH);
  const out: string[] = [];
  if (mid !== primary) out.push(mid);
  if (src !== primary && src !== mid) out.push(src);
  return out;
}

/** next/image 允许的 deviceSizes 子集，横幅 srcset 用 */
export const BANNER_WIDTHS = [750, 1080, 1200, 1920] as const;
/** 横幅 cover：手机按视口宽，桌面封顶 1300，避免移动端强行拉 760+ */
export const BANNER_SIZES = '(max-width: 768px) 100vw, min(100vw, 1300px)';

/** 站内静态图 / 本站域名图可走 /_next/image；其它外链保持原样，避免优化器 400 */
function canUseImageOptimizer(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const host = new URL(src).hostname;
    return isBrandHost(host);
  } catch {
    return false;
  }
}

/** 横幅响应式图：返回 src + srcSet（不可优化的外链只返回 src） */
export function bannerImageProps(
  src: string,
  quality = 75,
): { src: string; srcSet?: string; sizes?: string } {
  if (!canUseImageOptimizer(src)) return { src };
  const srcSet = BANNER_WIDTHS.map(
    (w) => `${buildOptimizedImageUrl(src, w, quality)} ${w}w`,
  ).join(', ');
  return {
    src: buildOptimizedImageUrl(src, 1200, quality),
    srcSet,
    sizes: BANNER_SIZES,
  };
}
