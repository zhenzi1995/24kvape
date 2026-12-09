import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/home/ProductGrid';
import { ContentSections } from '@/components/product/ProductContentSections';
import { fetchServerContentSections } from '@/lib/content/sections-server';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import {
  fetchCategoryBySlug,
  fetchProductsByCategory,
} from '@/lib/saleor/queries';
import { resolveProductList } from '@/lib/saleor/product-source';
import { translate } from '@/i18n/translate';
import { buildPageMetadata, getMarketLanguageCode } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { BRAND } from '@/config/brand';

interface PageProps {
  params: Promise<{ slug: string; market?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const market = await getServerMarketSegment();
  const lang = getMarketLanguageCode(market);
  const category = await fetchCategoryBySlug(slug);
  if (!category) return { title: translate(lang, 'collection.notFound') };

  return buildPageMetadata({
    title: `${category.name} | ${BRAND.name}`,
    description: translate(lang, 'meta.collectionDescription', {
      name: category.name,
    }),
    pathSuffix: `/categories/${slug}`,
    keywords: [category.name, 'disposable vape', BRAND.name],
  });
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const category = await fetchCategoryBySlug(slug);
  if (!category) notFound();

  const { products } = await fetchProductsByCategory(category.id, channel, 48);
  const list = resolveProductList(products);
  const categoryPath = localizePath(`/categories/${slug}`, market);
  const homePath = localizePath('/', market);
  const contentSections = await fetchServerContentSections({
    scope: 'category',
    target: slug,
    channel,
    locale: String(lang),
  });

  return (
    <section className="search-page collection-page category-page">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: category.name, path: categoryPath },
        ])}
      />
      <div className="search-page-head search-page-head--inline">
        <h1>{category.name}</h1>
      </div>

      <div className="collection-body">
        {list.length === 0 ? (
          <div className="search-empty">
            <p>{translate(lang, 'home.empty')}</p>
          </div>
        ) : (
          <ProductGrid products={list} variant="collection" />
        )}
      </div>
      <ContentSections scope="category" target={slug} initialSections={contentSections} />
    </section>
  );
}
