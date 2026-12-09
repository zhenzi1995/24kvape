/**
 * 静态打包时各动态路由要预渲染哪些页面。
 * 由 scripts/build-static.mjs 在构建副本里挂到对应页面的 generateStaticParams 上，
 * 源码里的页面本身不引用它，所以正常 SSR 部署不受影响。
 */
import {
  getChannelSlugFromMarketSegment,
  MYSTERY_BUNDLE_COLLECTION_SLUG,
  STORE_NAV_COLLECTIONS,
} from '@/config/store.config';
import { fetchAllProductsCached } from '@/lib/saleor/all-products-cache';
import { fetchCategories } from '@/lib/saleor/queries';
import { POLICY_DOCS_EN } from '@/lib/seo/policies';
import { SITE_BRANDS } from '@/config/brands';
import { getStaticMarket } from '@/lib/static-export';

type SlugParam = { slug: string };

function uniqueSlugs(slugs: Array<string | null | undefined>): SlugParam[] {
  return [...new Set(slugs.filter((s): s is string => Boolean(s?.trim())))].map(
    (slug) => ({ slug }),
  );
}

/** 本市场渠道里能看到的全部商品 */
export async function staticProductParams(): Promise<SlugParam[]> {
  const channel = getChannelSlugFromMarketSegment(getStaticMarket());
  const products = await fetchAllProductsCached(channel);
  return uniqueSlugs(products.map((p) => p.slug));
}

export async function staticCategoryParams(): Promise<SlugParam[]> {
  const roots = await fetchCategories();
  return uniqueSlugs(
    roots.flatMap((root) => [root.slug, ...(root.children ?? []).map((c) => c.slug)]),
  );
}

export function staticCollectionParams(): SlugParam[] {
  const channel = getChannelSlugFromMarketSegment(getStaticMarket());
  return uniqueSlugs([
    ...(STORE_NAV_COLLECTIONS[channel] ?? []).map((c) => c.collectionSlug),
    MYSTERY_BUNDLE_COLLECTION_SLUG,
  ]);
}

export function staticBrandParams(): SlugParam[] {
  return uniqueSlugs(SITE_BRANDS.map((brand) => brand.slug));
}

export function staticPolicyParams(): SlugParam[] {
  return uniqueSlugs(Object.keys(POLICY_DOCS_EN));
}

export function staticMarketParams(): Array<{ market: string }> {
  return [{ market: getStaticMarket() }];
}
