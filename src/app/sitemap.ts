export const dynamic = 'force-static';

import type { MetadataRoute } from 'next';
import { ENABLED_LOCAL_MARKET_CODES } from '@/config/markets.enabled';
import { MARKET_CATALOG } from '@/config/markets.catalog';
import {
  DEFAULT_CHANNEL_SLUG,
  MYSTERY_BUNDLE_COLLECTION_SLUG,
  NAV_COLLECTION_SLUGS,
  type ChannelSlug,
} from '@/config/store.config';
import { SITE_BRANDS } from '@/config/brands';
import { fetchProductsCached } from '@/lib/saleor/cached-queries';
import { resolveProductList } from '@/lib/saleor/product-source';
import { SITE_URL } from '@/lib/seo/constants';

const STATIC_PATHS = [
  '',
  '/shop',
  '/about',
  '/support',
  '/brand',
  '/categories',
  '/stores',
  '/trust',
  '/wholesale',
  '/contact',
];

const COLLECTION_PATHS = [
  ...new Set([
    ...Object.values(NAV_COLLECTION_SLUGS),
    MYSTERY_BUNDLE_COLLECTION_SLUG,
  ]),
].map((slug) => `/collections/${slug}`);

type Market = { segment: string; channel: string };

function markets(): Market[] {
  const locals = ENABLED_LOCAL_MARKET_CODES.map((code) => MARKET_CATALOG[code])
    .filter(Boolean)
    .map((entry) => ({
      segment: entry.urlSegment,
      channel: `${entry.urlSegment}-market`,
    }));
  return [{ segment: '', channel: DEFAULT_CHANNEL_SLUG }, ...locals];
}

function url(segment: string, path: string): string {
  const prefix = segment ? `/${segment}` : '';
  return `${SITE_URL}${prefix}${path}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const market of markets()) {
    for (const path of STATIC_PATHS) {
      entries.push({
        url: url(market.segment, path || '/'),
        lastModified: now,
        changeFrequency: path === '' ? 'daily' : 'weekly',
        priority: path === '' ? 1 : 0.7,
      });
    }

    for (const path of COLLECTION_PATHS) {
      entries.push({
        url: url(market.segment, path),
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }

    for (const brand of SITE_BRANDS) {
      entries.push({
        url: url(market.segment, `/brand/${brand.slug}`),
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }

    try {
      const page = await fetchProductsCached(200, undefined, market.channel as ChannelSlug);
      const products = resolveProductList(page.products);
      for (const product of products) {
        entries.push({
          url: url(market.segment, `/products/${product.slug}`),
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    } catch {
      // Saleor 暂时不可用时仍输出静态页，避免整个 sitemap 404
    }
  }

  return entries;
}
