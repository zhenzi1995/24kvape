'use client';

import { useEffect, useState } from 'react';
import { HomeMysteryBanners } from '@/components/home/HomeMysteryBannersCarousel';
import { MysteryBundle } from '@/components/home/MysteryBundle';
import {
  DEFAULT_CHANNEL_SLUG,
  MYSTERY_BUNDLE_COLLECTION_SLUG,
  type ChannelSlug,
} from '@/config/store.config';
import { resolveHomeBanners } from '@/lib/catalog/home-banners';
import { HOME_BANNER_FALLBACK } from '@/config/home-banner-fallback';
import { useStorefrontOpsForBanners } from '@/hooks/useStorefrontOps';
import type { StorefrontOpsSettings } from '@/lib/storefront-ops';
import { api } from '@/sdk';
import type { ProductListItem } from '@/lib/saleor/types';

/**
 * 首页头图区（运行时拉取，静态站改 Banner / 盲盒不必重打包）：
 * - 全球站 hub-market → 运营插件 Banner
 * - 其它本地渠道 → Saleor 合集 jing-xuan-mang-he 四个盲盒
 */
export function HomeHeroLive({
  channel,
  initialOps,
}: {
  channel: ChannelSlug;
  initialOps?: StorefrontOpsSettings | null;
}) {
  if (channel === DEFAULT_CHANNEL_SLUG) {
    return <HomeBannersLive initialOps={initialOps} />;
  }
  return <HomeMysteryLive channel={channel} />;
}

function HomeBannersLive({
  initialOps,
}: {
  initialOps?: StorefrontOpsSettings | null;
}) {
  const { settings: ops, ready } = useStorefrontOpsForBanners(initialOps ?? undefined);
  // 无 SSR 初始值时才骨架；有 initial 则首屏直接出 Banner 图（LCP）
  if (!ready) {
    return (
      <section className="mystery-banners" aria-busy>
        <div className="mystery-banner mystery-banner--skel" />
      </section>
    );
  }
  return (
    <HomeMysteryBanners banners={resolveHomeBanners(ops, HOME_BANNER_FALLBACK)} />
  );
}

function HomeMysteryLive({ channel }: { channel: ChannelSlug }) {
  const [products, setProducts] = useState<ProductListItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api.catalog
      .collection(MYSTERY_BUNDLE_COLLECTION_SLUG, { channel, first: 4 })
      .then((list) => {
        if (!cancelled) setProducts(list ?? []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [channel]);

  if (products === null) {
    return (
      <section className="flash" aria-busy>
        <div className="flash-list">
          {Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className="flash-card flash-card-placeholder home-instant-skel-card"
            >
              <div className="flash-img collection-skel-img" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  // 无商品也渲染（占位盲盒）；运营需在 Saleor 把合集挂到该渠道
  return <MysteryBundle products={products} />;
}
