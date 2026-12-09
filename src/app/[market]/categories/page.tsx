import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchCategories } from '@/lib/saleor/queries';
import {
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { buildPageMetadata, getMarketLanguageCode } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { translate } from '@/i18n/translate';
import { BRAND } from '@/config/brand';

export async function generateMetadata(): Promise<Metadata> {
  const market = await getServerMarketSegment();
  const lang = getMarketLanguageCode(market);
  const categoryLabel = translate(lang, 'store.category');
  return buildPageMetadata({
    title: `${categoryLabel} | ${BRAND.name}`,
    description: translate(lang, 'meta.collectionDescription', {
      name: categoryLabel,
    }),
    pathSuffix: '/categories',
  });
}

export default async function CategoriesPage() {
  const [lang, market, categories] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
    fetchCategories(),
  ]);
  const categoriesPath = localizePath('/categories', market);
  const homePath = localizePath('/', market);
  const categoryLabel = translate(lang, 'store.category');

  return (
    <section className="search-page collection-page category-page">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: categoryLabel, path: categoriesPath },
        ])}
      />
      <div className="search-page-head search-page-head--inline">
        <h1>{categoryLabel}</h1>
      </div>

      {categories.length === 0 ? (
        <div className="search-empty">
          <p>{translate(lang, 'home.empty')}</p>
        </div>
      ) : (
        <div className="category-index-grid">
          {categories.map((root) => (
            <section className="category-index-group" key={root.id}>
              <h2>
                <Link href={localizePath(`/categories/${root.slug}`, market)}>
                  {root.name}
                </Link>
              </h2>
              {root.children?.length ? (
                <ul>
                  {root.children.map((child) => (
                    <li key={child.id}>
                      <Link
                        href={localizePath(`/categories/${child.slug}`, market)}
                      >
                        {child.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
