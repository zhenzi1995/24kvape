import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TipsBanner } from '@/components/home/TipsBanner';
import { HomeMysteryBundleSection } from '@/components/home/HomeMysteryBundleSection';
import { HomePosterRow } from '@/components/home/HomePosterRow';
import { HomeBrandIntro } from '@/components/home/HomeBrandIntro';
import { HomeMerchantTrust } from '@/components/home/HomeMerchantTrust';
import { ContentSections } from '@/components/product/ProductContentSections';
import { fetchServerContentSections } from '@/lib/content/sections-server';
import { HomeProductSection } from '@/components/home/HomeProductSection';
import { HomeSectionsSkeleton } from '@/components/home/HomeSectionsSkeleton';
import { JsonLd } from '@/components/seo/JsonLd';
import { getServerChannelSlug, getServerLanguageCode, getServerMarketSegment } from '@/lib/market/server-locale';
import { buildPageMetadata } from '@/lib/seo';
import { localizePath } from '@/lib/market/market-path';
import { MARKET_SEO, resolveSeoMarket } from '@/lib/seo/constants';
import {
  buildOrganizationJsonLd,
  buildSiteNavigationJsonLd,
  buildWebSiteJsonLd,
} from '@/lib/seo/json-ld';
import {
  DEFAULT_MARKET_SEGMENT,
  MYSTERY_BUNDLE_COLLECTION_SLUG,
  NAV_COLLECTION_SLUGS,
} from '@/config/store.config';
/* index.css 已由 [market]/layout 引入，首页勿再 import，少一个 CSS 请求 */

export async function generateMetadata(): Promise<Metadata> {
  const market = await getServerMarketSegment();
  const copy = MARKET_SEO[resolveSeoMarket(market)];
  return buildPageMetadata({
    // absolute：避免被根 layout 的 title.template 再次拼接
    title: { absolute: copy.title },
    description: copy.description,
    keywords: copy.keywords,
  });
}

/**
 * Banner 不进 Suspense：静态 HTML 直接带真图 + preload，避免骨架拖死 LCP。
 * 商品区仍可 Suspense，不挡头图。
 */
async function HomeMain({
  channel,
  lang,
  hub,
}: {
  channel: Awaited<ReturnType<typeof getServerChannelSlug>>;
  lang: Awaited<ReturnType<typeof getServerLanguageCode>>;
  hub: boolean;
}) {
  const contentSections = await fetchServerContentSections({
    scope: 'global',
    channel,
    locale: String(lang),
  });

  return (
    <>
      {/*
       * 聚合站 Phase 1：默认站（无地域前缀）先放 6 个海报展位。
       * 品牌介绍 / 信誉 / 评论 / 渠道清理待底层改动确认后接入；
       * 本地站（/jp /pl …）继续用原来的盲盒头图。
       */}
      {hub ? (
        <>
          <HomePosterRow />
          <HomeBrandIntro lang={lang} />
          <HomeMerchantTrust channel={channel} lang={lang} />
        </>
      ) : (
        <HomeMysteryBundleSection channel={channel} />
      )}
      <ContentSections scope="global" initialSections={contentSections} />
      <TipsBanner />
      <Suspense fallback={<HomeSectionsSkeleton productsOnly />}>
        <HomeProductSection channel={channel} lang={lang} />
      </Suspense>
    </>
  );
}

export default async function HomePage() {
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const hub = market === DEFAULT_MARKET_SEGMENT;
  const homePath = localizePath('/', market);
  const searchPath = localizePath('/search', market);
  const seo = MARKET_SEO[resolveSeoMarket(market)];

  // 图一：站内链接候选页（Store / 畅销 / 盲盒 / 支持 / 关于）
  const sitelinkItems = [
    { name: 'Vape Store', path: localizePath('/shop', market) },
    {
      name: 'Best Sellers',
      path: localizePath(`/collections/${NAV_COLLECTION_SLUGS.bestSellers}`, market),
    },
    {
      name: 'Mystery Bundles',
      path: localizePath(`/collections/${MYSTERY_BUNDLE_COLLECTION_SLUG}`, market),
    },
    { name: 'Support', path: localizePath('/support', market) },
    { name: 'About Us', path: localizePath('/about', market) },
  ];

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebSiteJsonLd(homePath, searchPath)} />
      <JsonLd data={buildSiteNavigationJsonLd(sitelinkItems)} />
      <h1 className="sr-only">{seo.h1}</h1>
      <HomeMain channel={channel} lang={lang} hub={hub} />
    </>
  );
}
