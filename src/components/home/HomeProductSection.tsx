import { ProductGrid } from '@/components/home/ProductGrid';
import { HomeReviewWall } from '@/components/home/HomeReviewWall';
import { fetchProductsCached } from '@/lib/saleor/cached-queries';
import { resolveProductList } from '@/lib/saleor/product-source';
import { sortProductsRecommended } from '@/lib/saleor/product-list-sort';
import { getProductSku } from '@/lib/comments/product-sku';
import { loadHomeReviewWall } from '@/lib/comments/channel-reviews';
import { translate } from '@/i18n/translate';
import { HOME_PRODUCT_PAGE_SIZE } from '@/config/pagination.config';
import type { ChannelSlug } from '@/config/store.config';
import type { LanguageCode } from '@/config/store.config';
import type { ProductListItem } from '@/lib/saleor/types';
import { fetchStorefrontOpsSettings } from '@/lib/storefront-ops';
import { Suspense } from 'react';
import { HomeDealsStripLive } from '@/components/home/HomeDealsStripLive';

async function HomeReviewWallLoader({
  channel,
  products,
  lang,
}: {
  channel: ChannelSlug;
  products: ProductListItem[];
  lang: LanguageCode;
}) {
  const items = await loadHomeReviewWall(channel, products, lang).catch(() => []);
  return <HomeReviewWall items={items} lang={lang} />;
}

/**
 * 首页商品区：只等 Saleor 列表，不阻塞等评论统计（评论由客户端补齐）。
 * 排序先按售卖 metadata，避免多一次远程往返拖慢 TTFB。
 */
export async function HomeProductSection({
  channel,
  lang,
}: {
  channel: ChannelSlug;
  lang: LanguageCode;
}) {
  const [{ products: saleorProducts, hasNextPage, endCursor }, ops] =
    await Promise.all([
      fetchProductsCached(HOME_PRODUCT_PAGE_SIZE, undefined, channel),
      fetchStorefrontOpsSettings(),
    ]);
  const products = resolveProductList(saleorProducts);

  if (products.length === 0) {
    return (
      <section className="search-page">
        <div className="search-empty">
          <p>{translate(lang, 'home.empty')}</p>
        </div>
      </section>
    );
  }

  const ordered = sortProductsRecommended(products, new Map(), getProductSku);

  return (
    <>
      {/* 秒杀条客户端拉运营配置，静态站改假折扣不必重打包 */}
      <HomeDealsStripLive
        channel={channel}
        lang={lang}
        homepageProducts={ordered}
      />
      <ProductGrid
        key={channel}
        products={ordered}
        hasMore={saleorProducts.length > 0 && hasNextPage}
        initialCursor={endCursor}
        defaultSortMode="preserve"
        initialExploreHead={ops.explore ?? null}
        initialOps={ops}
      />
      <Suspense fallback={null}>
        <HomeReviewWallLoader channel={channel} products={ordered} lang={lang} />
      </Suspense>
    </>
  );
}
