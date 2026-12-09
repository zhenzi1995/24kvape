import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/home/ProductGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { fetchCategoryBySlug, fetchProductsByCategory } from '@/lib/saleor/queries';
import { resolveProductList } from '@/lib/saleor/product-source';
import { translate } from '@/i18n/translate';
import { buildPageMetadata, getMarketLanguageCode } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { BRAND } from '@/config/brand';
import { findBrandBySlug } from '@/config/brands';
import '@/styles/brand-page.css';

interface PageProps {
  params: Promise<{ slug: string; market?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const brand = findBrandBySlug(slug);
  const market = await getServerMarketSegment();
  const lang = getMarketLanguageCode(market);
  if (!brand) return { title: translate(lang, 'collection.notFound') };

  const brandTitleByLang: Partial<Record<typeof lang, string>> = {
    ja: `${brand.name} 使い捨て電子タバコ | ${BRAND.name}`,
    pl: `${brand.name} E-papierosy | ${BRAND.name}`,
    hu: `${brand.name} Eldobható e-cigaretta | ${BRAND.name}`,
    hr: `${brand.name} Jednokratni e-cigareti | ${BRAND.name}`,
    sk: `${brand.name} Jednorazové e-cigarety | ${BRAND.name}`,
    sl: `${brand.name} Enkratni e-cigareti | ${BRAND.name}`,
  };

  return buildPageMetadata({
    // 品牌详情：品牌词 + 业务词，标题公式与产品页一致
    title: brandTitleByLang[lang] || `${brand.name} Vapes - Fast Delivery | ${BRAND.name}`,
    description: translate(lang, brand.descKey),
    pathSuffix: `/brand/${slug}`,
    keywords: [brand.name, `${brand.name} vape`, `${brand.name} disposable`, BRAND.name],
  });
}

export default async function BrandDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const brand = findBrandBySlug(slug);
  if (!brand) notFound();

  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);

  const category = await fetchCategoryBySlug(brand.categorySlug);
  const { products } = category
    ? await fetchProductsByCategory(category.id, channel, 48)
    : { products: [] };
  const list = resolveProductList(products);

  const brandPath = localizePath(`/brand/${slug}`, market);
  const brandsPath = localizePath('/brand', market);
  const homePath = localizePath('/', market);

  return (
    <section className="brand-page brand-detail-page">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: translate(lang, 'brand.title'), path: brandsPath },
          { name: brand.name, path: brandPath },
        ])}
      />
      <div className="search-page-head search-page-head--inline">
        <h1>{brand.name}</h1>
      </div>
      <p className="brand-intro">{translate(lang, brand.descKey)}</p>

      <div className="collection-body">
        {list.length === 0 ? (
          <div className="search-empty">
            <p>{translate(lang, 'home.empty')}</p>
          </div>
        ) : (
          <ProductGrid products={list} variant="collection" />
        )}
      </div>
    </section>
  );
}
