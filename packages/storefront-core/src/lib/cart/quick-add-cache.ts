import { api } from '@/sdk';
import type { QuickAddProduct } from '@/lib/saleor/product-quick-add';
import { withSaleorThumbnailSize } from '@/lib/saleor/thumbnail-url';

const cache = new Map<string, QuickAddProduct>();
const inflight = new Map<string, Promise<QuickAddProduct | null>>();
const preloadedImages = new Set<string>();
const STORAGE_PREFIX = 'qa:';
const STORAGE_TTL_MS = 10 * 60_000;
/** 口味缩略图预热尺寸：弹框小圆图够用，避免拉满图 */
const OPTION_THUMB_SIZE = 256;

function readStorage(slug: string): QuickAddProduct | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; product: QuickAddProduct };
    if (Date.now() - parsed.ts > STORAGE_TTL_MS) {
      sessionStorage.removeItem(`${STORAGE_PREFIX}${slug}`);
      return null;
    }
    return parsed.product;
  } catch {
    return null;
  }
}

function writeStorage(slug: string, product: QuickAddProduct) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      `${STORAGE_PREFIX}${slug}`,
      JSON.stringify({ ts: Date.now(), product }),
    );
  } catch {
    // sessionStorage 满或隐私模式时忽略
  }
}

export function getCachedQuickAdd(slug: string): QuickAddProduct | null {
  const mem = cache.get(slug);
  if (mem) return mem;
  const stored = readStorage(slug);
  if (stored) {
    cache.set(slug, stored);
    return stored;
  }
  return null;
}

export function preloadQuickAddImages(product: QuickAddProduct | QuickAddPreviewLike) {
  if (typeof window === 'undefined') return;
  const urls = new Set<string>();
  if ('thumbnail' in product && product.thumbnail) {
    urls.add(withSaleorThumbnailSize(product.thumbnail, OPTION_THUMB_SIZE));
  }
  if ('optionGroups' in product) {
    for (const group of product.optionGroups) {
      for (const opt of group.options) {
        if (opt.imageUrl) {
          urls.add(withSaleorThumbnailSize(opt.imageUrl, OPTION_THUMB_SIZE));
        }
      }
    }
  }
  for (const url of urls) {
    if (preloadedImages.has(url)) continue;
    preloadedImages.add(url);
    const img = new window.Image();
    img.decoding = 'async';
    img.src = url;
  }
}

interface QuickAddPreviewLike {
  thumbnail?: string | null;
}

/** 拉一次并写入内存 + sessionStorage；同一个 key 的并发请求合并 */
function load(key: string, slug: string, channel?: string): Promise<QuickAddProduct | null> {
  const pending = inflight.get(key);
  if (pending) return pending;

  const task = api.catalog
    .quickAdd(slug, { channel })
    .then((data) => {
      if (!data) return null;
      cache.set(slug, data.product);
      writeStorage(slug, data.product);
      preloadQuickAddImages(data.product);
      return data.product;
    })
    .catch(() => null)
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, task);
  return task;
}

export function prefetchQuickAdd(slug: string, channel?: string): Promise<QuickAddProduct | null> {
  const cached = getCachedQuickAdd(slug);
  if (cached) {
    preloadQuickAddImages(cached);
    return Promise.resolve(cached);
  }
  return load(slug, slug, channel);
}

/** 后台刷新（含仓存），用于弹框已展示后静默更新 */
export function refreshQuickAdd(slug: string, channel?: string): Promise<QuickAddProduct | null> {
  return load(`bg:${slug}`, slug, channel);
}

/** 用详情页已有商品立刻灌缓存，点击弹框零等待 */
export function primeQuickAddCache(product: QuickAddProduct) {
  cache.set(product.slug, product);
  writeStorage(product.slug, product);
  preloadQuickAddImages(product);
}
