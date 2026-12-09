import { api } from '@/sdk';
import type { Product } from '@/lib/saleor/types';
import {
  prefetchOptimizedImages,
  prefetchProductHeroImage,
  LIST_IMAGE_WIDTH,
} from '@/lib/runtime/prefetch-image';

const inflight = new Map<string, Promise<boolean>>();

function warmProductImages(product: Product): void {
  const urls: string[] = [];
  if (product.thumbnail?.url) {
    prefetchProductHeroImage(product.thumbnail.url);
    urls.push(product.thumbnail.url);
  }
  for (const m of product.media ?? []) {
    if (m.type === 'IMAGE' && m.url) urls.push(m.url);
  }
  // 只预热主图 + 少量画廊，减轻带宽与缩略图服务压力
  prefetchOptimizedImages(urls.slice(0, 2), LIST_IMAGE_WIDTH);
}

/** 预拉详情页 Saleor 数据 + 图片，预热服务端 unstable_cache */
export function prefetchPdpProduct(slug: string, channel?: string): Promise<boolean> {
  if (!slug) return Promise.resolve(false);

  const key = `${channel ?? 'default'}:${slug}`;
  const pending = inflight.get(key);
  if (pending) return pending;

  const task = api.catalog
    .product(slug, { channel })
    .then((data) => {
      if (!data) return false;
      warmProductImages(data.product);
      return true;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, task);
  return task;
}
