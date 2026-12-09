import type { ProductListItem } from '@/lib/saleor/types';
import { brandKey } from '@/config/brand';

export interface PdpBrowseNavItem {
  slug: string;
  name: string;
  thumbnail?: string | null;
  price?: { amount: number; currency: string } | null;
  subtitle?: string | null;
}

export interface PdpBrowseNavState {
  /** 市场前缀前的路径，如 /store */
  listPath: string;
  items: PdpBrowseNavItem[];
  ts: number;
}

const STORAGE_KEY = brandKey('pdp-browse-nav');
const TTL_MS = 6 * 60 * 60_000;
const MAX_ITEMS = 200;

/** 商品 → 上一件/下一件导航项（列表页写入、SDK 返回共用） */
export function toNavItem(product: ProductListItem): PdpBrowseNavItem {
  const price = product.pricing?.priceRange?.start?.gross ?? null;
  return {
    slug: product.slug,
    name: product.name,
    thumbnail: product.thumbnail?.url ?? null,
    price: price ? { amount: price.amount, currency: price.currency } : null,
    subtitle: product.category?.name ?? null,
  };
}

/** 列表页写入当前浏览顺序，详情页据此找上一件/下一件 */
export function savePdpBrowseNav(
  listPath: string,
  products: ProductListItem[],
): void {
  if (typeof window === 'undefined') return;
  const path = listPath.trim() || '/shop';
  const items = products
    .filter((p) => Boolean(p?.slug))
    .slice(0, MAX_ITEMS)
    .map(toNavItem);
  if (items.length === 0) return;
  const payload: PdpBrowseNavState = {
    listPath: path.startsWith('/') ? path : `/${path}`,
    items,
    ts: Date.now(),
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 隐私模式 / 配额满时忽略
  }
}

export function readPdpBrowseNav(): PdpBrowseNavState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PdpBrowseNavState;
    if (
      !parsed ||
      typeof parsed.ts !== 'number' ||
      !Array.isArray(parsed.items) ||
      typeof parsed.listPath !== 'string'
    ) {
      return null;
    }
    if (Date.now() - parsed.ts > TTL_MS) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function findBrowseNeighbors(slug: string): {
  listPath: string;
  prev: PdpBrowseNavItem | null;
  next: PdpBrowseNavItem | null;
} | null {
  if (!slug) return null;
  const state = readPdpBrowseNav();
  if (!state || state.items.length === 0) return null;
  const idx = state.items.findIndex((item) => item.slug === slug);
  if (idx < 0) {
    return { listPath: state.listPath, prev: null, next: null };
  }
  return {
    listPath: state.listPath,
    prev: idx > 0 ? state.items[idx - 1]! : null,
    next: idx < state.items.length - 1 ? state.items[idx + 1]! : null,
  };
}
