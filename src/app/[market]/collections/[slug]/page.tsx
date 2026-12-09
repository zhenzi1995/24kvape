import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CollectionProductSection } from '@/components/collection/CollectionProductSection';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { STORE_NAV_COLLECTIONS } from '@/config/store.config';
import type { ChannelSlug, NavCollectionConfig } from '@/config/store.config';
import { translateNavLabel } from '@/i18n/translate';
import { translate } from '@/i18n/translate';
import { buildPageMetadata } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { getCollectionSeo } from '@/lib/seo/constants';
import { buildBreadcrumbJsonLd } from '@/lib/seo/json-ld';
import { BRAND } from '@/config/brand';

interface PageProps {
  params: Promise<{ slug: string; market?: string }>;
}

function getNavConfig(
  channel: ChannelSlug,
  slug: string,
): NavCollectionConfig | undefined {
  return STORE_NAV_COLLECTIONS[channel].find((c) => c.collectionSlug === slug);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const channel = await getServerChannelSlug();
  const lang = await getServerLanguageCode();
  const market = await getServerMarketSegment();
  const navConfig = getNavConfig(channel, slug);
  if (!navConfig) return { title: translate(lang, 'collection.notFound') };

  const name = translateNavLabel(lang, slug, navConfig.label) ?? slug;
  const collectionSeo = getCollectionSeo(slug, market);
  return buildPageMetadata({
    title: collectionSeo?.title ?? `${name} | ${BRAND.name}`,
    description:
      collectionSeo?.description ??
      translate(lang, 'meta.collectionDescription', { name }),
    pathSuffix: `/collections/${slug}`,
    keywords: collectionSeo?.keywords ?? [name, 'disposable vape', BRAND.name],
  });
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const navConfig = getNavConfig(channel, slug);

  if (!navConfig) notFound();

  const label = translateNavLabel(lang, slug, navConfig.label) ?? slug;
  const collectionSeo = getCollectionSeo(slug, market);
  const heading = collectionSeo?.h1 ?? label;
  const collectionPath = localizePath(`/collections/${slug}`, market);
  const homePath = localizePath('/', market);

  return (
    <section className="search-page collection-page">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: BRAND.name, path: homePath },
          { name: label, path: collectionPath },
        ])}
      />
      <div className="search-page-head search-page-head--inline">
        <h1>{heading}</h1>
      </div>

      <div className="collection-body">
        {/* 不包 Suspense：服务端一次出齐，避免骨架→真网格 CLS */}
        <CollectionProductSection
          slug={slug}
          channel={channel}
          lang={lang}
          label={label}
          saleorName={label}
          hasCollectionMeta
          market={market}
        />
      </div>
    </section>
  );
}
