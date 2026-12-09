import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { StoreCatalog } from '@/components/store/StoreCatalog';
import {
  fetchProductsCached,
  fetchReviewStatsForSkusCached,
} from '@/lib/saleor/cached-queries';
import { getProductSku } from '@/lib/comments/product-sku';
import { resolveProductList } from '@/lib/saleor/product-source';
import { MOCK_PRODUCTS } from '@/lib/catalog/mock-products';
import { enrichProductListWithWarehouseStock } from '@/lib/saleor/warehouse-stock';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { buildPageMetadata } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { absoluteUrl } from '@/lib/seo/constants';
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
} from '@/lib/seo/json-ld';
import { translate } from '@/i18n/translate';
/* index.css 已由 market layout 引入 */
import '@/styles/store-catalog.css';
import { BRAND } from '@/config/brand';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    titleKey: 'meta.storeTitle',
    descriptionKey: 'meta.storeDescription',
    pathSuffix: '/shop',
  });
}

export default async function StorePage() {
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);

  const allPage = await fetchProductsCached(60, undefined, channel);
  const resolved = resolveProductList(
    allPage.products,
    MOCK_PRODUCTS.slice(0, 60),
  );
  // 用渠道仓真实可用覆盖列表库存（关追踪后 quantityAvailable 常是假有货）
  const all = await enrichProductListWithWarehouseStock(resolved, channel);
  const productsByFilter = {
    all,
    bestSellers: all,
    topRated: all,
    localWarehouse: all,
  };

  const reviewStats = await fetchReviewStatsForSkusCached(
    channel,
    all.map(getProductSku),
  );

  const storePath = localizePath('/shop', market);
  const homePath = localizePath('/', market);
  const storeName = translate(lang, 'nav.vapeStore');
  const storeDescription = translate(lang, 'meta.storeDescription');

  return (
    <section className="store-page">
      <h1 className="store-hero-title">{translate(lang, 'store.zoneTitle')}</h1>
      <p className="store-seo-intro">
        {translate(lang, 'meta.storeDescription')}
      </p>
      <Link
        className="store-category-index-link"
        href={localizePath('/categories', market)}
      >
        {translate(lang, 'store.category')} →
      </Link>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: storeName, path: storePath },
        ])}
      />
      <JsonLd
        data={buildCollectionJsonLd({
          name: storeName,
          description: storeDescription,
          url: absoluteUrl(storePath),
          products: all.slice(0, 24).map((p) => ({
            name: p.name,
            url: absoluteUrl(localizePath(`/products/${p.slug}`, market)),
            image: p.thumbnail?.url,
          })),
        })}
      />
      <StoreCatalog
        key={channel}
        productsByFilter={productsByFilter}
        initialReviewStats={reviewStats}
      />
    </section>
  );
}
