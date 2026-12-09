import { cache } from 'react';
import { DEFAULT_CHANNEL_SLUG } from '@/config/store.config';
import { saleorClient } from '@/lib/saleor/client';
import { saleorLanguageCodeCandidates } from '@/lib/saleor/language';
import type { Product, ProductListItem } from '@/lib/saleor/types';

/** 列表/卡片共用字段（含自定义属性与 metadata） */
export const PRODUCT_LIST_FIELDS = `
  id
  name
  slug
  thumbnail(size: 512, format: WEBP) { url alt }
  metadata { key value }
  attributes {
    attribute { slug name }
    values { name plainText richText }
  }
  pricing {
    onSale
    priceRange { start { gross { amount currency } } }
    priceRangeUndiscounted { start { gross { amount currency } } }
    priceRangePrior { start { gross { amount currency } } }
  }
  category { name slug parent { name slug } }
  variants {
    id
    name
    quantityAvailable
    pricing { price { gross { amount currency } } }
  }
`;

const PRODUCTS_QUERY = `
  query Products($channel: String!, $first: Int!, $after: String) {
    products(channel: $channel, first: $first, after: $after) {
      edges {
        node {
          ${PRODUCT_LIST_FIELDS}
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const PRODUCT_BY_SLUG_QUERY = `
  query ProductBySlug($slug: String!, $channel: String!, $languageCode: LanguageCodeEnum!) {
    product(slug: $slug, channel: $channel) {
      id
      name
      slug
      description
      seoTitle
      seoDescription
      translation(languageCode: $languageCode) {
        name
        description
        seoTitle
        seoDescription
      }
      thumbnail(size: 512, format: WEBP) { url alt }
      media { url(size: 512, format: WEBP) alt type }
      metadata { key value }
      pricing {
        onSale
        priceRange { start { gross { amount currency } } }
        priceRangeUndiscounted { start { gross { amount currency } } }
        priceRangePrior { start { gross { amount currency } } }
      }
      category { name slug }
      attributes {
        attribute {
          slug
          name
          translation(languageCode: $languageCode) { name }
        }
        values {
          name
          plainText
          richText
          slug
          translation(languageCode: $languageCode) { name plainText richText }
        }
      }
      variants {
        id
        name
        sku
        quantityAvailable
        media { url(size: 512, format: WEBP) alt type }
        pricing { price { gross { amount currency } } }
        translation(languageCode: $languageCode) { name }
        attributes {
          attribute {
            slug
            name
            translation(languageCode: $languageCode) { name }
          }
          values {
            name
            slug
            translation(languageCode: $languageCode) { name }
          }
        }
      }
    }
  }
`;

/** 旧版无 language 时的兜底查询 */
const PRODUCT_BY_SLUG_QUERY_FALLBACK = `
  query ProductBySlug($slug: String!, $channel: String!) {
    product(slug: $slug, channel: $channel) {
      id
      name
      slug
      description
      seoTitle
      seoDescription
      thumbnail(size: 512, format: WEBP) { url alt }
      media { url(size: 512, format: WEBP) alt type }
      metadata { key value }
      pricing {
        onSale
        priceRange { start { gross { amount currency } } }
        priceRangeUndiscounted { start { gross { amount currency } } }
        priceRangePrior { start { gross { amount currency } } }
      }
      category { name slug }
      attributes {
        attribute { slug name }
        values { name plainText richText slug }
      }
      variants {
        id
        name
        sku
        quantityAvailable
        media { url(size: 512, format: WEBP) alt type }
        pricing { price { gross { amount currency } } }
        attributes {
          attribute { slug name }
          values { name slug }
        }
      }
    }
  }
`;

type ProductWithTranslations = Product & {
  translation?: {
    name?: string | null;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
  } | null;
  variants?: Array<
    NonNullable<Product['variants']>[number] & {
      translation?: { name?: string | null } | null;
    }
  >;
};

function filledText(value?: string | null): string | null {
  const text = value?.trim();
  return text ? text : null;
}

/** 日语描述在 JA，属性名常在 JA_JP，两边都要留下 */
function mergeProductTranslations(
  base: ProductWithTranslations,
  incoming: ProductWithTranslations,
): ProductWithTranslations {
  const attributes = (base.attributes ?? []).map((attr) => {
    const other = (incoming.attributes ?? []).find(
      (row) => row.attribute.slug === attr.attribute.slug,
    );
    if (!other) return attr;
    return {
      ...attr,
      attribute: {
        ...attr.attribute,
        translation: {
          name:
            filledText(other.attribute.translation?.name) ??
            attr.attribute.translation?.name,
        },
      },
      values: attr.values.map((value) => {
        const match = other.values.find(
          (row) =>
            (value.slug && row.slug === value.slug) || row.name === value.name,
        );
        if (!match?.translation) return value;
        return {
          ...value,
          translation: {
            name: filledText(match.translation.name) ?? value.translation?.name,
            plainText:
              filledText(match.translation.plainText) ??
              value.translation?.plainText,
            richText:
              filledText(match.translation.richText) ??
              value.translation?.richText,
          },
        };
      }),
    };
  });

  const variants = (base.variants ?? []).map((variant) => {
    const other = (incoming.variants ?? []).find((row) => row.id === variant.id);
    const translated = filledText(other?.translation?.name);
    if (!translated) return variant;
    return { ...variant, translation: { name: translated } };
  });

  return {
    ...base,
    translation: {
      name: filledText(incoming.translation?.name) ?? base.translation?.name,
      description:
        filledText(incoming.translation?.description) ??
        base.translation?.description,
      seoTitle:
        filledText(incoming.translation?.seoTitle) ??
        base.translation?.seoTitle,
      seoDescription:
        filledText(incoming.translation?.seoDescription) ??
        base.translation?.seoDescription,
    },
    attributes,
    variants,
  };
}

function applyProductTranslations(product: ProductWithTranslations): Product {
  const name = filledText(product.translation?.name) || product.name;
  const description =
    filledText(product.translation?.description) || product.description;
  const seoTitle =
    filledText(product.translation?.seoTitle) ||
    filledText(product.seoTitle) ||
    null;
  const seoDescription =
    filledText(product.translation?.seoDescription) ||
    filledText(product.seoDescription) ||
    null;
  return {
    ...product,
    name,
    description,
    seoTitle,
    seoDescription,
    attributes: product.attributes,
    variants: product.variants?.map((variant) => ({
      ...variant,
      name: filledText(variant.translation?.name) || variant.name,
    })),
  };
}

const CATEGORIES_QUERY = `
  query Categories($first: Int!) {
    categories(first: $first, level: 0) {
      edges {
        node {
          id
          name
          slug
          children(first: 30) {
            edges { node { id name slug } }
          }
        }
      }
    }
  }
`;

const CATEGORY_BY_SLUG_QUERY = `
  query CategoryBySlug($slug: String!) {
    category(slug: $slug) {
      id
      name
      slug
      parent { id name slug }
      children(first: 30) {
        edges { node { id name slug } }
      }
    }
  }
`;

const PRODUCTS_BY_CATEGORY_QUERY = `
  query ProductsByCategory(
    $channel: String!
    $first: Int!
    $after: String
    $categories: [ID!]!
  ) {
    products(
      channel: $channel
      first: $first
      after: $after
      filter: { categories: $categories }
    ) {
      edges {
        node {
          ${PRODUCT_LIST_FIELDS}
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

export interface SaleorCategoryNode {
  id: string;
  name: string;
  slug: string;
  parent?: { id: string; name: string; slug: string } | null;
  children?: SaleorCategoryNode[];
}

/** 导航用：父分类 + 子分类展平（父在前） */
export interface NavCategoryItem {
  id: string;
  name: string;
  slug: string;
  parentSlug?: string | null;
}

const COLLECTIONS_QUERY = `
  query Collections($channel: String!, $first: Int!) {
    collections(first: $first, channel: $channel) {
      edges {
        node {
          id
          name
          slug
          description
          backgroundImage(size: 512) { url alt }
        }
      }
    }
  }
`;

const COLLECTION_BY_SLUG_QUERY = `
  query CollectionBySlug($slug: String!, $channel: String!, $first: Int!) {
    collection(slug: $slug, channel: $channel) {
      id
      name
      slug
      description
      backgroundImage(size: 512) { url alt }
      products(first: $first) {
        edges {
          node {
            ${PRODUCT_LIST_FIELDS}
          }
        }
      }
    }
  }
`;

export interface SaleorCollection {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  backgroundImage?: { url: string; alt?: string | null } | null;
}

export interface NavCollectionItem {
  label: string;
  slug: string;
  name: string;
}

type ProductsConnection = {
  products: {
    edges: Array<{ node: ProductListItem }>;
    pageInfo: { hasNextPage: boolean; endCursor?: string };
  };
};

type ProductPageResult = {
  products: ProductListItem[];
  hasNextPage: boolean;
  endCursor?: string;
};

/** 商品分页查询的公共壳：失败只在开发环境告警，返回空页 */
async function requestProductPage(
  label: string,
  channel: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<ProductPageResult> {
  try {
    const data = await saleorClient.request<ProductsConnection>(query, variables);
    return {
      products: data.products.edges.map((e) => e.node),
      hasNextPage: data.products.pageInfo.hasNextPage,
      endCursor: data.products.pageInfo.endCursor,
    };
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[Saleor] ${label} failed:`, channel, message);
    }
    return { products: [], hasNextPage: false };
  }
}

export function fetchProducts(
  first = 12,
  after?: string,
  channel: string = DEFAULT_CHANNEL_SLUG,
): Promise<ProductPageResult> {
  return requestProductPage('fetchProducts', channel, PRODUCTS_QUERY, {
    channel,
    first,
    after,
  });
}

/** 拉取渠道下全部商品（分页合并） */
export async function fetchAllProducts(
  channel: string = DEFAULT_CHANNEL_SLUG,
  pageSize = 100,
): Promise<ProductListItem[]> {
  const all: ProductListItem[] = [];
  let after: string | undefined;
  let guard = 0;

  while (guard < 50) {
    guard += 1;
    const { products, hasNextPage, endCursor } = await fetchProducts(
      pageSize,
      after,
      channel,
    );
    all.push(...products);
    if (!hasNextPage || !endCursor || products.length === 0) break;
    after = endCursor;
  }

  return all;
}

export const fetchProductBySlug = cache(async (
  slug: string,
  channel: string = DEFAULT_CHANNEL_SLUG,
  languageCode: string = 'en',
): Promise<Product | null> => {
  const candidates = saleorLanguageCodeCandidates(languageCode);
  let merged: ProductWithTranslations | null = null;
  let lastErr: unknown;

  for (const saleorLang of candidates) {
    try {
      const data = await saleorClient.request<{
        product: ProductWithTranslations | null;
      }>(PRODUCT_BY_SLUG_QUERY, { slug, channel, languageCode: saleorLang });
      if (!data.product) continue;
      merged = merged
        ? mergeProductTranslations(merged, data.product)
        : data.product;
    } catch (err) {
      lastErr = err;
    }
  }

  if (merged) return applyProductTranslations(merged);

  try {
    const data = await saleorClient.request<{ product: Product | null }>(
      PRODUCT_BY_SLUG_QUERY_FALLBACK,
      { slug, channel },
    );
    return data.product;
  } catch (fallbackErr) {
    if (process.env.NODE_ENV === 'development') {
      console.error(
        '[Saleor] fetchProductBySlug failed:',
        slug,
        channel,
        candidates,
        lastErr,
        fallbackErr,
      );
    }
    return null;
  }
});

export async function searchProducts(
  query: string,
  first = 24,
  channel: string = DEFAULT_CHANNEL_SLUG,
): Promise<ProductListItem[]> {
  const term = query.trim();
  if (!term) return [];

  try {
    const data = await saleorClient.request<{
      products: { edges: Array<{ node: ProductListItem }> };
    }>(
      `
      query SearchProducts($channel: String!, $first: Int!, $search: String!) {
        products(channel: $channel, first: $first, filter: { search: $search }) {
          edges {
            node {
              ${PRODUCT_LIST_FIELDS}
            }
          }
        }
      }
    `,
      { channel, first, search: term },
    );
    const hits = data.products.edges.map((e) => e.node);
    if (hits.length > 0) return hits;
    // Saleor 全文索引可能未建立（新建产品未生成 search_vector），
    // 兜底：拉取频道产品列表，按名称/slug 在内存中匹配。
    return await searchProductsByName(term, first, channel);
  } catch {
    return await searchProductsByName(term, first, channel);
  }
}

async function searchProductsByName(
  term: string,
  first: number,
  channel: string,
): Promise<ProductListItem[]> {
  try {
    const allProducts: ProductListItem[] = [];
    let after: string | undefined;
    const maxPages = 3;
    for (let page = 0; page < maxPages; page += 1) {
      const { products, hasNextPage, endCursor } = await fetchProducts(100, after, channel);
      allProducts.push(...products);
      if (!hasNextPage || !endCursor || allProducts.length >= 300) break;
      after = endCursor;
    }
    const tokens = term
      .toLowerCase()
      .split(/[\s\-_]+/)
      .filter(Boolean);
    if (tokens.length === 0) return [];

    const matched = allProducts.filter((node) => {
        const haystack = `${node.name ?? ''} ${node.slug ?? ''} ${node.category?.name ?? ''}`
          .toLowerCase()
          .replace(/[\s\-_]+/g, ' ');
        return tokens.every((token) => haystack.includes(token));
      });
    return matched.slice(0, first);
  } catch {
    return [];
  }
}

export async function fetchCategories(): Promise<SaleorCategoryNode[]> {
  try {
    const data = await saleorClient.request<{
      categories: {
        edges: Array<{
          node: {
            id: string;
            name: string;
            slug: string;
            children?: {
              edges: Array<{ node: { id: string; name: string; slug: string } }>;
            };
          };
        }>;
      };
    }>(CATEGORIES_QUERY, { first: 30 });
    return data.categories.edges.map((e) => ({
      id: e.node.id,
      name: e.node.name,
      slug: e.node.slug,
      children: (e.node.children?.edges ?? []).map((c) => ({
        id: c.node.id,
        name: c.node.name,
        slug: c.node.slug,
      })),
    }));
  } catch {
    return [];
  }
}

/** 顶栏菜单：父分类 + 子分类（按树顺序展平） */
export async function fetchNavCategories(): Promise<NavCategoryItem[]> {
  const roots = await fetchCategories();
  const items: NavCategoryItem[] = [];
  // 只展示子分类（Bang / QQ Bang / Air 等）；父级「一次性电子烟」不进导航
  for (const root of roots) {
    for (const child of root.children ?? []) {
      items.push({
        id: child.id,
        name: child.name,
        slug: child.slug,
        parentSlug: root.slug,
      });
    }
  }
  return items;
}

export const fetchCategoryBySlug = cache(async (
  slug: string,
): Promise<SaleorCategoryNode | null> => {
  try {
    const data = await saleorClient.request<{
      category: {
        id: string;
        name: string;
        slug: string;
        parent?: { id: string; name: string; slug: string } | null;
        children?: {
          edges: Array<{ node: { id: string; name: string; slug: string } }>;
        };
      } | null;
    }>(CATEGORY_BY_SLUG_QUERY, { slug });
    if (!data.category) return null;
    return {
      id: data.category.id,
      name: data.category.name,
      slug: data.category.slug,
      parent: data.category.parent ?? null,
      children: (data.category.children?.edges ?? []).map((c) => ({
        id: c.node.id,
        name: c.node.name,
        slug: c.node.slug,
      })),
    };
  } catch {
    return null;
  }
});

export function fetchProductsByCategory(
  categoryId: string,
  channel: string = DEFAULT_CHANNEL_SLUG,
  first = 48,
  after?: string,
): Promise<ProductPageResult> {
  return requestProductPage(
    'fetchProductsByCategory',
    channel,
    PRODUCTS_BY_CATEGORY_QUERY,
    { channel, first, after, categories: [categoryId] },
  );
}

export async function fetchCollections(
  channel: string = DEFAULT_CHANNEL_SLUG,
  first = 20,
): Promise<SaleorCollection[]> {
  try {
    const data = await saleorClient.request<{
      collections: { edges: Array<{ node: SaleorCollection }> };
    }>(COLLECTIONS_QUERY, { channel, first });
    return data.collections.edges.map((e) => e.node);
  } catch {
    return [];
  }
}

/** 浏览器 / 服务端均可调用（无 React cache） */
export async function fetchCollectionBySlugLive(
  slug: string,
  channel: string = DEFAULT_CHANNEL_SLUG,
  first = 24,
): Promise<{ collection: SaleorCollection | null; products: ProductListItem[] }> {
  try {
    const data = await saleorClient.request<{
      collection: (SaleorCollection & {
        products: { edges: Array<{ node: ProductListItem }> };
      }) | null;
    }>(COLLECTION_BY_SLUG_QUERY, { slug, channel, first });

    if (!data.collection) {
      return { collection: null, products: [] };
    }

    const { products, ...collection } = data.collection;
    return {
      collection,
      products: products.edges.map((e) => e.node),
    };
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[Saleor] fetchCollectionBySlug failed:', slug, channel, err);
    }
    return { collection: null, products: [] };
  }
}

export const fetchCollectionBySlug = cache(
  (slug: string, channel?: string, first?: number) =>
    fetchCollectionBySlugLive(slug, channel, first),
);

/** 按 store.config 映射解析当前渠道头部导航系列 */
export const fetchNavCollections = cache(async (
  channel: string = DEFAULT_CHANNEL_SLUG,
): Promise<NavCollectionItem[]> => {
  const { STORE_NAV_COLLECTIONS } = await import('@/config/store.config');
  const config = STORE_NAV_COLLECTIONS[channel as keyof typeof STORE_NAV_COLLECTIONS];
  if (!config?.length) return [];

  const collections = await fetchCollections(channel);
  const nameMap = new Map(collections.map((c) => [c.slug, c.name]));

  return config.map((item) => ({
    label: item.label,
    slug: item.collectionSlug,
    name: nameMap.get(item.collectionSlug) ?? item.label,
  }));
});
