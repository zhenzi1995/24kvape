import { ProductDetailClient } from '@/components/product/ProductDetailClient';
import { ProductChannelUnavailable } from '@/components/product/ProductChannelUnavailable';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchProductBySlugResolvedCached } from '@/lib/saleor/cached-queries';
import { fetchChannelDeliveryEstimateCached } from '@/lib/saleor/channel-delivery';
import { fetchProductReviewSeed } from '@/lib/comments/product-review-seed';
import { fetchServerContentSections } from '@/lib/content/sections-server';
import type { RenderedSection } from '@/components/product/content-section-types';
import { getServerLanguageCode } from '@/lib/market/server-locale';
import { getServerIsMobile } from '@/lib/runtime/server-device';
import { buildProductJsonLd } from '@/lib/seo/product-metadata';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import {
  enrichProductSeoName,
  extractMlFromDescription,
} from '@/lib/seo/product-name-formula';
import { parseProductDescription } from '@/lib/saleor/product-description';
import { enrichProductWithWarehouseStock } from '@/lib/saleor/warehouse-stock';
import { localizePath } from '@/lib/market/market-path';
import { IS_STATIC_EXPORT } from '@/lib/static-export';
import type { ChannelSlug } from '@/config/store.config';
import { BRAND } from '@/config/brand';

function asChannelSlug(value: string): ChannelSlug {
  return value as ChannelSlug;
}

interface ProductDetailLoaderProps {
  slug: string;
  market: string;
  channel: ChannelSlug;
}

// 线上 SSR 要保 TTFB 所以限时；静态打包在构建期跑，没有用户在等，放宽到取得到为止，
// 这样评论结构化数据和配送时效不会因为偶发变慢而缺席（结构本身不变）。
const REVIEW_SEED_BUDGET_MS = IS_STATIC_EXPORT ? 15_000 : 450;
const DELIVERY_BUDGET_MS = IS_STATIC_EXPORT ? 8_000 : 280;
const CONTENT_BUDGET_MS = IS_STATIC_EXPORT ? 15_000 : 600;

/** 评论 seed 限时，超时则交给客户端空闲加载，避免拖垮 TTFB */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), ms);
    }),
  ]);
}

/** 先拉商品；仓存必须等真实结果（发布用），评论 seed 仍限时 */
export async function ProductDetailLoader({
  slug,
  market,
  channel,
}: ProductDetailLoaderProps) {
  const [lang, isMobile] = await Promise.all([
    getServerLanguageCode(),
    getServerIsMobile(),
  ]);
  const { product: raw, resolvedChannel } =
    await fetchProductBySlugResolvedCached(slug, channel, lang);

  if (!raw) {
    return <ProductChannelUnavailable slug={slug} />;
  }

  // 仓存 / 评论 seed / 送达预估三者互不依赖：同时发起，总耗时取最慢者而非三者相加
  // 评论系统 productSku = Saleor slug（见 getProductSku），勿传 variants.sku
  const reviewSku = raw.slug || slug;
  const reviewSeedTask = withTimeout(
    fetchProductReviewSeed(
      asChannelSlug(resolvedChannel),
      reviewSku,
      lang,
      { includeAi: false },
    ).catch(() => null),
    REVIEW_SEED_BUDGET_MS,
  );
  const deliveryTask = withTimeout(
    fetchChannelDeliveryEstimateCached(resolvedChannel),
    DELIVERY_BUDGET_MS,
  );
  const contentTask = withTimeout(
    fetchServerContentSections({
      scope: 'product',
      productSku: reviewSku,
      channel: resolvedChannel,
      locale: lang,
    }).catch(() => []),
    CONTENT_BUDGET_MS,
  );

  // 详情页库存/预约徽章依赖渠道仓真实可用量，不可短超时跳过
  const [enriched, reviewSeed, delivery, contentSections] = await Promise.all([
    enrichProductWithWarehouseStock(raw, resolvedChannel).catch(() => null),
    reviewSeedTask,
    deliveryTask,
    contentTask,
  ]);
  const product = enriched ?? raw;

  const deliveryEstimate = delivery ?? {
    minDays: resolvedChannel === 'hub-market' ? 15 : 3,
    maxDays: resolvedChannel === 'hub-market' ? 20 : 7,
    source: 'fallback' as const,
  };

  const jsonLd = buildProductJsonLd(
    product,
    market,
    reviewSeed,
    deliveryEstimate,
  );
  const productPath = localizePath(`/products/${product.slug}`, market);
  const homePath = localizePath('/', market);
  const { plain } = parseProductDescription(product.description);
  const crumbName = enrichProductSeoName(product.name, {
    ml: extractMlFromDescription(plain),
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          ...(product.category?.name
            ? [{ name: product.category.name, path: homePath }]
            : []),
          { name: crumbName, path: productPath },
        ])}
      />
      <ProductDetailClient
        product={product}
        reviewSeed={reviewSeed}
        sourceChannel={resolvedChannel}
        deliveryEstimate={deliveryEstimate}
        initialDesktop={!isMobile}
        contentSections={contentSections ?? undefined}
      />
    </>
  );
}
