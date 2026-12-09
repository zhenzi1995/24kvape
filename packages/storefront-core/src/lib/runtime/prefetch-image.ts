/** 图片清晰度：列表源图要够大；详情主图走 CDN 直出，避免优化器排队 */

import { withSaleorThumbnailSize } from '@/lib/saleor/thumbnail-url';
import {
  IMAGE_QUALITY,
  LIST_IMAGE_WIDTH,
  HERO_IMAGE_WIDTH,
  GALLERY_IMAGE_WIDTH,
  THUMB_IMAGE_WIDTH,
  LIST_IMAGE_SIZES,
  FLASH_IMAGE_SIZES,
  buildOptimizedImageUrl,
  listImageSrc,
} from '@/lib/runtime/image-src';

export { withSaleorThumbnailSize } from '@/lib/saleor/thumbnail-url';
export {
  IMAGE_QUALITY,
  LIST_IMAGE_WIDTH,
  HERO_IMAGE_WIDTH,
  GALLERY_IMAGE_WIDTH,
  THUMB_IMAGE_WIDTH,
  LIST_IMAGE_SIZES,
  FLASH_IMAGE_SIZES,
  buildOptimizedImageUrl,
  listImageSrc,
};

/** 详情主图：Saleor CDN 直链（已按 size 裁好），跳过 next/image 冷启动排队 */
export function buildHeroCdnUrl(src: string, size = HERO_IMAGE_WIDTH): string {
  return withSaleorThumbnailSize(src, size);
}

/** 口味/侧栏小图 CDN */
export function thumbImageSrc(src: string, size = THUMB_IMAGE_WIDTH): string {
  return withSaleorThumbnailSize(src, size);
}

/** 预热 Next 图片优化结果 */
export function prefetchOptimizedImage(
  src: string,
  width = HERO_IMAGE_WIDTH,
  quality = IMAGE_QUALITY,
): void {
  if (typeof window === 'undefined' || !src) return;
  const url = buildOptimizedImageUrl(src, width, quality);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = url;
}

/** 原图 CDN 预热（InstantShell / 详情主图可直接用） */
export function prefetchRawImage(src: string): void {
  if (typeof window === 'undefined' || !src) return;
  const img = new window.Image();
  img.decoding = 'async';
  img.src = src;
}

/** 列表点进详情：预热已验证可用的 512 尺寸（勿预热 1024 CDN，易超时） */
export function prefetchProductHeroImage(src: string | null | undefined): void {
  if (!src) return;
  prefetchOptimizedImage(src, LIST_IMAGE_WIDTH);
  prefetchRawImage(buildHeroCdnUrl(src, HERO_IMAGE_WIDTH));
}

export function prefetchOptimizedImages(
  srcs: string[],
  width = HERO_IMAGE_WIDTH,
  quality = IMAGE_QUALITY,
): void {
  const seen = new Set<string>();
  for (const src of srcs) {
    if (!src || seen.has(src)) continue;
    seen.add(src);
    prefetchOptimizedImage(src, width, quality);
  }
}

export function prefetchHeroCdnImages(srcs: string[], size = HERO_IMAGE_WIDTH): void {
  const seen = new Set<string>();
  for (const src of srcs) {
    if (!src || seen.has(src)) continue;
    seen.add(src);
    prefetchRawImage(buildHeroCdnUrl(src, size));
  }
}
