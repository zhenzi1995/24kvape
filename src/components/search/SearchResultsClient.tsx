'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProductGrid } from '@/components/home/ProductGrid';
import { SearchHub } from '@/components/search/SearchHub';
import { SearchPageShell } from '@/components/search/SearchPageShell';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { api } from '@/sdk';
import type { ProductListItem } from '@/lib/saleor/types';

/**
 * 搜索页：页面本身是 noindex 的静态壳，关键词在浏览器里读 ?q= 后问 Saleor。
 */
export function SearchResultsClient() {
  return (
    <Suspense fallback={null}>
      <SearchPageShell>
        <SearchBody />
      </SearchPageShell>
    </Suspense>
  );
}

function SearchBody() {
  const term = useSearchParams().get('q')?.trim() ?? '';
  const { channelSlug } = useLocale();
  const { t } = useTranslation();
  const [state, setState] = useState<{ term: string; products: ProductListItem[] } | null>(null);

  useEffect(() => {
    if (!term) return;
    let cancelled = false;
    void api.catalog.search(term, { channel: channelSlug }).then((products) => {
      if (!cancelled) setState({ term, products });
    });
    return () => {
      cancelled = true;
    };
  }, [term, channelSlug]);

  if (!term) return <SearchHub />;

  const products = state?.term === term ? state.products : null;

  return (
    <section className="search-page search-page--results">
      <div className="search-page-head">
        <h1>{t('search.title')}</h1>
        <p>
          {t('search.keyword')}
          <strong>{term}</strong>
          {products === null
            ? ''
            : products.length > 0
              ? ` · ${t('search.count', { count: products.length })}`
              : ` · ${t('search.noResults')}`}
        </p>
      </div>

      {products === null ? null : products.length > 0 ? (
        <ProductGrid products={products} variant="compact" />
      ) : (
        <div className="search-empty">
          <p>{t('search.emptyTitle', { query: term })}</p>
          <p>{t('search.emptyHint')}</p>
        </div>
      )}
    </section>
  );
}
