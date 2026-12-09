'use client';

import { memo } from 'react';
import Link from 'next/link';
import type { ProductListItem } from '@/lib/saleor/types';
import { formatPrice } from '@/lib/format';
import { StarRating } from '@/components/ui/StarRating';
import { getProductEmoji } from '@/lib/catalog/mock-products';
import {
  formatReviewCount,
  getCardBrandAndCategory,
  getProductHighlights,
} from '@/lib/saleor/product-card-fields';
import { DealProgressBar } from '@/components/home/DealProgressBar';
import { useProductWarmer } from '@/hooks/useProductWarmer';
import type { StorefrontOpsSettings } from '@/lib/storefront-ops';
import {
  resolveDealDiscountPercent,
  resolveDisplayCompareAt,
} from '@/lib/catalog/fake-deals';
import { getProductListStockInfo } from '@/lib/saleor/product-list-stock';
import { getProductSku } from '@/lib/comments/product-sku';
import { useProductReviewStat } from '@/contexts/ProductReviewStatsContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { hardenProductTitleDisplay } from '@/lib/catalog/format-product-card-title';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import {
  LIST_IMAGE_WIDTH,
  listImageFallbackSrcs,
  listImageSrc,
} from '@/lib/runtime/image-src';
import { BRAND } from '@/config/brand';

interface ProductCardProps {
  product: ProductListItem;
  imagePriority?: boolean;
  /** 由 ProductGrid 统一订阅后下发，卡片不再各自请求/订阅 */
  ops: StorefrontOpsSettings;
  /** 秒杀区：精简卡（无口味/亮点/评论）+ 进度条 */
  flashProgress?: boolean;
}

/** 首页列表卡：图下按参考站顺序 — 分类/口味、标题、绿标签、价格+评价 */
export const ProductCard = memo(function ProductCard({
  product,
  imagePriority = false,
  ops,
  flashProgress = false,
}: ProductCardProps) {
  const { t } = useTranslation();
  const { languageCode, channelSlug } = useLocale();
  const { lp } = useLocalizedPath();
  const productHref = lp(`/products/${product.slug}`);
  const warmHandlers = useProductWarmer()(product, productHref);

  const price = product.pricing?.priceRange?.start?.gross;
  const prior = product.pricing?.priceRangePrior?.start?.gross;
  const { percent: dealPercent, deal } = resolveDealDiscountPercent(
    ops.deals,
    channelSlug,
    product,
  );
  const { compare: comparePrice, percent: discountPercent } =
    resolveDisplayCompareAt(price, prior ?? null, dealPercent);
  const imageUrl = product.thumbnail?.url;
  const imgSrc = imageUrl ? listImageSrc(imageUrl) : null;
  const imgFallbacks = imageUrl ? listImageFallbackSrcs(imageUrl) : undefined;
  const emoji = getProductEmoji(product.id);
  const showDiscount = Boolean(comparePrice && price && comparePrice.amount > price.amount);

  const reviewStat = useProductReviewStat(getProductSku(product));
  const stockInfo = getProductListStockInfo(product.variants);

  const highlights = flashProgress ? [] : getProductHighlights(product).slice(0, 3);
  const { brand, category } = flashProgress
    ? { brand: null, category: null }
    : getCardBrandAndCategory(product);
  const flavorLabel =
    !flashProgress && stockInfo.variantCount > 1
      ? t('home.flavorCount', { count: stockInfo.variantCount })
      : null;
  const reviewCount = reviewStat?.count ?? 0;
  const reviewStars = reviewStat?.stars ?? 0;
  /** 同 URL 的两条链必须同名，否则 Lighthouse「相同链接用途一致」不过 */
  const cardAriaLabel = product.name;

  return (
    <div
      className={`product-card-wrap${flashProgress ? ' product-card-wrap--flash' : ''}`}
      {...warmHandlers}
    >
      <div className="product-card-body">
        <Link className="product-card" href={productHref} aria-label={cardAriaLabel}>
          <div className="product-img">
            {imgSrc ? (
              <ProductFillImage
                src={imgSrc}
                alt={`${product.name} – ${BRAND.name}`}
                width={LIST_IMAGE_WIDTH}
                height={LIST_IMAGE_WIDTH}
                fit="contain"
                priority={imagePriority}
                fallbackSrcs={imgFallbacks}
              />
            ) : (
              <span className="prod-emoji">{emoji}</span>
            )}
          </div>

          {flashProgress ? (
            <div className="product-info">
              <p className="product-title-block">
                <span className="product-title-text">
                  {hardenProductTitleDisplay(product.name)}
                </span>
              </p>
              {deal ? (
                <DealProgressBar deal={deal} productKey={product.id} compact />
              ) : null}
            </div>
          ) : (
            <div className="product-info product-info--ref">
              {brand || category ? (
                <p className="product-ref-meta">
                  {brand ? <span className="product-ref-brand">{brand}</span> : null}
                  {category ? <span className="product-ref-cat">{category}</span> : null}
                </p>
              ) : null}
              <p className="product-title-block">
                <span className="product-title-text">
                  {hardenProductTitleDisplay(product.name)}
                </span>
              </p>
              {highlights.length > 0 ? (
                <div className="product-hl-row product-hl-row--plain">
                  {highlights.map((tag, i) => (
                    <span key={`${tag}-${i}`} className="product-hl-chip product-hl-chip--plain">
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="product-ref-rate">
                <span className="stars" aria-hidden="true">
                  <StarRating count={reviewStars} />
                </span>
                <span className="product-ref-rate-text">
                  {formatReviewCount(String(reviewCount), languageCode) || '0'}
                </span>
              </div>
            </div>
          )}
        </Link>

        <Link className="product-card-foot" href={productHref} aria-label={cardAriaLabel}>
          {flashProgress ? (
            <div className="flash-card-action">
              <div className="product-price">
                {showDiscount ? (
                  <span className="product-discount-badge product-discount-badge--inline">
                    -{discountPercent}%
                  </span>
                ) : null}
                <span className="p-now">
                  {formatPrice(price, '—', languageCode)}
                </span>
                {comparePrice ? (
                  <span className="p-old">
                    {formatPrice(comparePrice, '—', languageCode)}
                  </span>
                ) : null}
              </div>
              <span className="flash-card-grab">{t('home.dealsGrab')}</span>
            </div>
          ) : (
            <>
              <div className="product-ref-buyline">
                <div className="product-ref-price">
                  <span className="p-now">{formatPrice(price, '—', languageCode)}</span>
                  {showDiscount && comparePrice ? (
                    <span className="p-old">
                      {formatPrice(comparePrice, '—', languageCode)}
                    </span>
                  ) : null}
                </div>
                {flavorLabel ? (
                  <span className="product-ref-flavor">{flavorLabel}</span>
                ) : null}
              </div>
              {deal ? (
                <div className="product-ref-deal">
                  <span className="product-ref-deal-thumb" aria-hidden="true">
                    {imgSrc ? (
                      <ProductFillImage
                        src={imgSrc}
                        alt=""
                        width={72}
                        height={72}
                        fit="contain"
                        fallbackSrcs={imgFallbacks}
                      />
                    ) : (
                      <span className="product-ref-deal-emoji">{emoji}</span>
                    )}
                  </span>
                  <span className="product-ref-deal-copy">
                    <span className="product-ref-deal-title">
                      {showDiscount && discountPercent ? (
                        <>
                          {t('home.dealOfferLead')}
                          <span className="product-ref-deal-pct">-{discountPercent}%</span>
                        </>
                      ) : (
                        t('home.dealOfferPlain')
                      )}
                    </span>
                    <span className="product-ref-deal-sub">
                      <DealProgressBar deal={deal} productKey={product.id} timerOnly />
                    </span>
                  </span>
                  <span className="product-ref-deal-ribbon" aria-hidden="true">
                    <span>{t('home.dealRibbon')}</span>
                  </span>
                </div>
              ) : null}
              {!stockInfo.allOutOfStock && stockInfo.showLowStock ? (
                <p className="product-stock-note">{t('home.lowStock')}</p>
              ) : null}
            </>
          )}
        </Link>
      </div>
    </div>
  );
});
