'use client';

import { ProductDetailView } from '@/components/product/ProductDetailView';
import type { Product } from '@/lib/saleor/types';
import type { ProductReviewSeed } from '@/lib/comments/product-review-seed';
import type { ChannelDeliveryEstimate } from '@/lib/saleor/channel-delivery';
import type { RenderedSection } from '@/components/product/content-section-types';

interface ProductDetailClientProps {
  product: Product;
  reviewSeed?: ProductReviewSeed | null;
  /** 实际有货/上架的 Saleor 渠道（全球站可能与 URL 渠道不同） */
  sourceChannel?: string;
  deliveryEstimate?: ChannelDeliveryEstimate | null;
  initialDesktop?: boolean;
  contentSections?: RenderedSection[];
}

/** 直出详情主体，避免 dynamic 分包再卡一层骨架 */
export function ProductDetailClient({
  product,
  reviewSeed = null,
  sourceChannel,
  deliveryEstimate = null,
  initialDesktop = true,
  contentSections,
}: ProductDetailClientProps) {
  return (
    <ProductDetailView
      product={product}
      reviewSeed={reviewSeed}
      sourceChannel={sourceChannel}
      deliveryEstimate={deliveryEstimate}
      initialDesktop={initialDesktop}
      contentSections={contentSections}
    />
  );
}
