import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { fetchCategoryBySlug, fetchProductsByCategory } from '@/lib/saleor/queries';
import { translate } from '@/i18n/translate';
import { buildPageMetadata } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { BRAND } from '@/config/brand';
import { SITE_BRANDS } from '@/config/brands';
import '@/styles/brand-page.css';

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLanguageCode();
  return buildPageMetadata({
    title: translate(lang, 'brand.title'),
    description: translate(lang, 'brand.metaDescription'),
    pathSuffix: '/brand',
    keywords: ['vape brands', 'disposable vape brands', BRAND.name],
  });
}

/** 每个品牌的产品数（类目缺失时为 0，卡片仍展示） */
async function brandCounts(channel: string): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  await Promise.all(
    SITE_BRANDS.map(async (b) => {
      try {
        const category = await fetchCategoryBySlug(b.categorySlug);
        if (!category) {
          counts[b.slug] = 0;
          return;
        }
        const { products } = await fetchProductsByCategory(category.id, channel, 48);
        counts[b.slug] = products.length;
      } catch {
        counts[b.slug] = 0;
      }
    }),
  );
  return counts;
}

export default async function BrandListPage() {
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const counts = await brandCounts(channel);
  const brandPath = localizePath('/brand', market);
  const homePath = localizePath('/', market);

  return (
    <section className="brand-page">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: translate(lang, 'brand.title'), path: brandPath },
        ])}
      />
      <div className="search-page-head search-page-head--inline">
        <h1>{translate(lang, 'brand.title')}</h1>
      </div>

      <div className="brand-grid">
        {SITE_BRANDS.map((b) => (
          <Link
            key={b.slug}
            className="brand-card"
            href={localizePath(`/brand/${b.slug}`, market)}
          >
            <span className="brand-card-badge" style={{ background: b.accent }} aria-hidden="true">
              {b.name.charAt(0)}
            </span>
            <strong className="brand-card-name">{b.name}</strong>
            <span className="brand-card-count">
              {translate(lang, 'brand.products', { count: counts[b.slug] ?? 0 })}
            </span>
            <span className="brand-card-desc">{translate(lang, b.descKey)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
