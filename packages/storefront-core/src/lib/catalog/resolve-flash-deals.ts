import type { FakeDealCampaign } from '@/lib/storefront-ops';
import type { ProductListItem } from '@/lib/saleor/types';
import { listLiveDealsForChannel, matchFakeDeal } from '@/lib/catalog/fake-deals';

/** 从运营秒杀配置 + 渠道商品列表解析当前渠道秒杀品（最多 limit 个） */
export function resolveFlashDealProducts(
  campaigns: FakeDealCampaign[] | undefined,
  channelSlug: string,
  homepageProducts: ProductListItem[],
  limit = 4,
): ProductListItem[] {
  const liveDeals = listLiveDealsForChannel(campaigns, channelSlug);
  if (!liveDeals.length) return [];

  const bySlug = new Map(homepageProducts.map((p) => [p.slug, p]));
  const byId = new Map(homepageProducts.map((p) => [p.id, p]));
  const ordered: ProductListItem[] = [];
  const seen = new Set<string>();

  const push = (product: ProductListItem | undefined | null) => {
    if (!product?.id) return;
    const key = product.slug || product.id;
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(product);
  };

  for (const deal of liveDeals) {
    if (deal.allProducts) {
      for (const product of homepageProducts) {
        if (matchFakeDeal([deal], channelSlug, product)) push(product);
      }
      continue;
    }
    for (const row of deal.products ?? []) {
      const hit =
        (row.slug ? bySlug.get(row.slug) : undefined) ||
        (row.id ? byId.get(row.id) : undefined);
      push(hit);
      if (ordered.length >= limit) return ordered.slice(0, limit);
    }
  }

  if (ordered.length < limit) {
    for (const product of homepageProducts) {
      if (matchFakeDeal(liveDeals, channelSlug, product)) push(product);
      if (ordered.length >= limit) break;
    }
  }

  return ordered.slice(0, limit);
}
