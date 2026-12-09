import { HOME_PRODUCT_PAGE_SIZE } from '@/config/pagination.config';
import { toNavItem, type PdpBrowseNavItem } from '@/lib/catalog/pdp-browse-nav';
import {
  fetchAllProducts,
  fetchCategoryBySlug,
  fetchCollectionBySlugLive,
  fetchNavCategories,
  fetchNavCollections,
  fetchProducts,
  fetchProductsByCategory,
  searchProducts,
} from '@/lib/saleor/queries';
import { fetchProductBySlugAcrossChannels } from '@/lib/saleor/global-products';
import { fetchQuickAddProduct } from '@/lib/saleor/product-quick-add';
import type { Product, ProductListItem } from '@/lib/saleor/types';
import {
  enrichProductListWithWarehouseStock,
  enrichProductWithWarehouseStock,
} from '@/lib/saleor/warehouse-stock';
import { cacheKeyParts, withShortCache } from '@/lib/runtime/short-cache';
import { resolveScope } from '../scope';
import type { Scope } from '../types';

/** 目录类只读接口：直接问 Saleor 公开 GraphQL。全部是「查询」：失败返回 null。 */

const LIST_TTL_MS = 60_000;
const ALL_PRODUCTS_TTL_MS = 120_000;
const NAV_TTL_MS = 300_000;

export interface ProductPage {
  products: ProductListItem[];
  hasNextPage: boolean;
  endCursor: string | null;
}

export type QuickAddProductData = NonNullable<Awaited<ReturnType<typeof fetchQuickAddProduct>>>;

function toNavItemOrNull(product: ProductListItem | undefined): PdpBrowseNavItem | null {
  return product?.slug ? toNavItem(product) : null;
}

export const catalog = {
  /** 商品分页列表；category 传分类 slug，不传 = 全部 */
  async products(params: Scope & { category?: string; after?: string } = {}): Promise<ProductPage | null> {
    const { channel } = resolveScope(params);
    const category = params.category?.trim() ?? '';
    const after = params.after?.trim() || undefined;
    try {
      const result = await withShortCache(
        cacheKeyParts('products', channel, category, after ?? ''),
        LIST_TTL_MS,
        async () => {
          if (!category) return fetchProducts(HOME_PRODUCT_PAGE_SIZE, after, channel);
          const found = await fetchCategoryBySlug(category);
          if (!found?.id) return { products: [], hasNextPage: false, endCursor: null };
          return fetchProductsByCategory(found.id, channel, HOME_PRODUCT_PAGE_SIZE, after);
        },
      );
      const products = await enrichProductListWithWarehouseStock(
        result.products,
        channel,
      );
      return {
        products,
        hasNextPage: result.hasNextPage,
        endCursor: result.endCursor ?? null,
      };
    } catch {
      return null;
    }
  },

  /** 关键词搜索（当前渠道） */
  async search(term: string, scope: Scope & { limit?: number } = {}): Promise<ProductListItem[]> {
    const query = term.trim();
    if (!query) return [];
    const { channel } = resolveScope(scope);
    const limit = scope.limit ?? 24;
    try {
      return await withShortCache(cacheKeyParts('search', channel, query.toLowerCase(), limit), LIST_TTL_MS, () =>
        searchProducts(query, limit, channel),
      );
    } catch {
      return [];
    }
  },

  /** 商品详情（含渠道仓库存）；本渠道没有时会在其它渠道里找 */
  async product(slug: string, scope: Scope = {}): Promise<{ product: Product; channel: string } | null> {
    const { channel, lang } = resolveScope(scope);
    try {
      const { product: raw, resolvedChannel } = await fetchProductBySlugAcrossChannels(slug, channel, lang);
      const product = await enrichProductWithWarehouseStock(raw, resolvedChannel);
      return product ? { product, channel: resolvedChannel } : null;
    } catch {
      return null;
    }
  },

  /** 快速加购弹窗需要的精简商品；strict = 只查当前渠道（购物车切渠道校验用） */
  async quickAdd(
    slug: string,
    opts: Scope & { strict?: boolean } = {},
  ): Promise<{ product: QuickAddProductData; channel: string } | null> {
    const { channel, lang } = resolveScope(opts);
    try {
      const product = await fetchQuickAddProduct(slug, channel, lang, { strict: opts.strict });
      return product ? { product, channel } : null;
    } catch {
      return null;
    }
  },

  /** 详情页「上一个 / 下一个」商品 */
  async neighbors(
    slug: string,
    scope: Scope = {},
  ): Promise<{ prev: PdpBrowseNavItem | null; next: PdpBrowseNavItem | null; listPath: string } | null> {
    const empty = { prev: null, next: null, listPath: '/shop' };
    if (!slug.trim()) return empty;
    const { channel } = resolveScope(scope);
    try {
      const products = await withShortCache(
        cacheKeyParts('all-products', channel),
        ALL_PRODUCTS_TTL_MS,
        () => fetchAllProducts(channel),
      );
      const idx = products.findIndex((p) => p.slug === slug);
      if (idx < 0) return empty;
      return {
        prev: toNavItemOrNull(products[idx - 1]),
        next: toNavItemOrNull(products[idx + 1]),
        listPath: '/shop',
      };
    } catch {
      return null;
    }
  },

  /** 导航里的合集 */
  async navCollections(scope: Scope = {}) {
    const { channel } = resolveScope(scope);
    try {
      return await withShortCache(cacheKeyParts('nav-collections', channel), NAV_TTL_MS, () =>
        fetchNavCollections(channel),
      );
    } catch {
      return null;
    }
  },

  /** 导航里的分类 */
  async navCategories() {
    try {
      return await withShortCache('nav-categories', NAV_TTL_MS, () => fetchNavCategories());
    } catch {
      return null;
    }
  },

  /** 合集商品（首页盲盒等）；渠道未发布该合集时返回 [] */
  async collection(
    slug: string,
    scope: Scope & { first?: number } = {},
  ): Promise<ProductListItem[] | null> {
    const name = slug.trim();
    if (!name) return [];
    const { channel } = resolveScope(scope);
    const first = scope.first ?? 24;
    try {
      const { products } = await fetchCollectionBySlugLive(name, channel, first);
      return products;
    } catch {
      return null;
    }
  },
};
