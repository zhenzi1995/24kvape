'use client';

import { useEffect, useState } from 'react';
import { HomeDealsStrip } from '@/components/home/HomeDealsStrip';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import {
  listLiveDealsForChannel,
  matchFakeDeal,
} from '@/lib/catalog/fake-deals';
import type { ChannelSlug, LanguageCode } from '@/config/store.config';
import type { ProductListItem } from '@/lib/saleor/types';
import { api } from '@/sdk';

/**
 * 首页秒杀条：运行时读运营 deals，静态站改假折扣后不必重打包。
 */
export function HomeDealsStripLive({
  channel,
  lang,
  homepageProducts,
}: {
  channel: ChannelSlug;
  lang: LanguageCode;
  homepageProducts: ProductListItem[];
}) {
  const ops = useStorefrontOps();
  const [dealProducts, setDealProducts] = useState<ProductListItem[]>([]);

  useEffect(() => {
    const liveDeals = listLiveDealsForChannel(ops.deals, channel);
    if (!liveDeals.length) {
      setDealProducts([]);
      return;
    }

    let cancelled = false;
    void (async () => {
      const byKey = new Map<string, ProductListItem>();
      const remember = (product: ProductListItem | null | undefined) => {
        if (!product?.id) return;
        const key = product.slug || product.id;
        if (!byKey.has(key)) byKey.set(key, product);
      };

      const homeBySlug = new Map(homepageProducts.map((p) => [p.slug, p]));
      const homeById = new Map(homepageProducts.map((p) => [p.id, p]));

      for (const product of homepageProducts) {
        if (matchFakeDeal(liveDeals, channel, product)) remember(product);
      }

      const wanted = new Map<string, { id?: string; slug?: string }>();
      for (const deal of liveDeals) {
        if (deal.allProducts) continue;
        for (const row of deal.products ?? []) {
          const slug = row.slug?.trim();
          const id = row.id?.trim();
          const key = slug || id;
          if (!key || wanted.has(key)) continue;
          wanted.set(key, { id, slug });
        }
      }

      await Promise.all(
        [...wanted.values()].map(async ({ id, slug }) => {
          if (slug && homeBySlug.has(slug)) {
            remember(homeBySlug.get(slug));
            return;
          }
          if (id && homeById.has(id)) {
            remember(homeById.get(id));
            return;
          }
          if (!slug) return;
          const found = await api.catalog.product(slug, { channel, lang });
          if (found?.product) {
            remember(found.product as unknown as ProductListItem);
          }
        }),
      );

      if (cancelled) return;

      const ordered: ProductListItem[] = [];
      const seen = new Set<string>();
      const push = (product: ProductListItem | undefined) => {
        if (!product?.id) return;
        const key = product.slug || product.id;
        if (seen.has(key)) return;
        seen.add(key);
        ordered.push(product);
      };

      for (const deal of liveDeals) {
        if (deal.allProducts) {
          for (const product of homepageProducts) {
            if (matchFakeDeal([deal], channel, product)) push(product);
          }
          continue;
        }
        for (const row of deal.products ?? []) {
          const hit =
            (row.slug ? byKey.get(row.slug) : undefined) ||
            (row.id
              ? [...byKey.values()].find((p) => p.id === row.id)
              : undefined);
          push(hit);
        }
      }

      setDealProducts(ordered.slice(0, 10));
    })();

    return () => {
      cancelled = true;
    };
  }, [ops.deals, channel, lang, homepageProducts]);

  if (!dealProducts.length) return null;
  return <HomeDealsStrip products={dealProducts} ops={ops} lang={lang} />;
}
