'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ChannelSlug, LanguageCode } from '@/config/store.config';
import type { ProductListItem } from '@/lib/saleor/types';
import type { StorefrontOpsSettings } from '@/lib/storefront-ops';
import { listLiveDealsForChannel, matchFakeDeal } from '@/lib/catalog/fake-deals';
import { resolveFlashDealProducts } from '@/lib/catalog/resolve-flash-deals';
import { api } from '@/sdk';

export type UseFlashDealProductsInput = {
  deals: StorefrontOpsSettings['deals'];
  channel: ChannelSlug | string;
  products: ProductListItem[];
  lang: LanguageCode;
  /** 秒杀条最多展示几个，默认 8 */
  limit?: number;
};

export type UseFlashDealProductsResult = {
  dealProducts: ProductListItem[];
  regularProducts: ProductListItem[];
};

/**
 * 当前渠道秒杀品（运营配置 + 列表匹配 + 缺 slug 补拉）。
 *
 * 皮肤用法：
 * ```ts
 * const { dealProducts, regularProducts } = useFlashDealProducts({
 *   deals: ops.deals,
 *   channel,
 *   products,
 *   lang,
 *   limit: 4,
 * });
 * ```
 * UI（卡片布局 / 标题）留在皮肤；这里只产出数据，换站可直接复用。
 */
export function useFlashDealProducts({
  deals,
  channel,
  products,
  lang,
  limit = 8,
}: UseFlashDealProductsInput): UseFlashDealProductsResult {
  const seed = useMemo(
    () => resolveFlashDealProducts(deals, channel, products, limit),
    [deals, channel, products, limit],
  );
  const [dealProducts, setDealProducts] = useState(seed);

  useEffect(() => {
    setDealProducts(seed);
    const liveDeals = listLiveDealsForChannel(deals, channel);
    if (!liveDeals.length) return;

    const wantedSlugs = new Set<string>();
    for (const deal of liveDeals) {
      if (deal.allProducts) continue;
      for (const row of deal.products ?? []) {
        const slug = row.slug?.trim();
        if (slug && !products.some((p) => p.slug === slug)) wantedSlugs.add(slug);
      }
    }
    if (!wantedSlugs.size) return;

    let cancelled = false;
    void (async () => {
      const extra: ProductListItem[] = [];
      await Promise.all(
        [...wantedSlugs].map(async (slug) => {
          const found = await api.catalog.product(slug, {
            channel: channel as ChannelSlug,
            lang,
          });
          if (found?.product) extra.push(found.product as unknown as ProductListItem);
        }),
      );
      if (cancelled || !extra.length) return;
      setDealProducts(
        resolveFlashDealProducts(deals, channel, [...products, ...extra], limit),
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [seed, deals, channel, products, lang, limit]);

  const dealIds = useMemo(
    () => new Set(dealProducts.map((p) => p.id)),
    [dealProducts],
  );

  const regularProducts = useMemo(() => {
    if (!dealIds.size) {
      return products.filter((p) => !matchFakeDeal(deals, channel, p));
    }
    return products.filter((p) => !dealIds.has(p.id));
  }, [products, dealIds, deals, channel]);

  return { dealProducts, regularProducts };
}
