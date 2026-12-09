import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductDetailLoader } from '@/components/product/ProductDetailLoader';
import { fetchProductBySlugCached } from '@/lib/saleor/cached-queries';
import { getServerChannelSlug, getServerLanguageCode } from '@/lib/market/server-locale';
import { buildProductMetadata } from '@/lib/seo/product-metadata';
import { translate } from '@/i18n/translate';

interface PageProps {
  params: Promise<{ slug: string; market: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, market } = await params;
  const channel = await getServerChannelSlug();
  const lang = await getServerLanguageCode();
  const product = await fetchProductBySlugCached(slug, channel, lang);
  if (!product) {
    return { title: translate(lang, 'meta.productDetail') };
  }
  return buildProductMetadata(product, market, slug);
}

export default async function ProductPage({ params }: PageProps) {
  const { slug, market } = await params;
  const channel = await getServerChannelSlug();

  return (
    <div className="pdp-page">
      <Suspense fallback={<ProductDetailLoading />}>
        <ProductDetailLoader slug={slug} market={market} channel={channel} />
      </Suspense>
    </div>
  );
}

function ProductDetailLoading() {
  return (
    <section className="pdp pdp-skeleton" aria-busy="true" aria-label="Loading product">
      <div className="pdp-left">
        <div className="pdp-gallery">
          <div className="gallery-main pdp-sk-block" />
        </div>
        <div className="pdp-reviews pdp-sk-panel">
          <div className="pdp-sk-line pdp-sk-line-lg" />
          <div className="pdp-sk-line" />
          <div className="pdp-sk-line" />
        </div>
      </div>
      <div className="pdp-info">
        <div className="pdp-sk-line pdp-sk-line-sm" />
        <div className="pdp-sk-line pdp-sk-line-title" />
        <div className="pdp-sk-line" />
        <div className="pdp-sk-line pdp-sk-line-price" />
        <div className="pdp-sk-actions">
          <div className="pdp-sk-block pdp-sk-qty" />
          <div className="pdp-sk-block pdp-sk-btn" />
        </div>
      </div>
    </section>
  );
}
