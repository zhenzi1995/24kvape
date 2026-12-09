import type { Metadata } from 'next';
import { getServerMarketSegment } from '@/lib/market/server-locale';
import { isDefaultMarket } from '@/lib/market/market-path';
import { translate } from '@/i18n/translate';
import {
  absoluteUrl,
  DEFAULT_OG_IMAGE,
  MARKET_SEO,
  resolveSeoMarket,
  SITE_NAME,
  SITE_URL,
} from '@/lib/seo/constants';
import { MARKET_CATALOG } from '@/config/markets.catalog';
import { getEnabledLocalMarketCodes } from '@/config/local-markets-runtime';
import type { LanguageCode } from '@/config/store.config';

/** 本地化 SEO 用市场默认语言，不跟随用户 cookie 语言 */
export function getMarketLanguageCode(market: string): LanguageCode {
  const entry = Object.values(MARKET_CATALOG).find(
    (item) => item.urlSegment === market.toLowerCase(),
  );
  return (entry?.defaultLanguage ?? 'en') as LanguageCode;
}

export async function buildMarketAlternates(pathSuffix = '') {
  const suffix = pathSuffix.startsWith('/')
    ? pathSuffix
    : pathSuffix
      ? `/${pathSuffix}`
      : '';
  /** 仅 BCP 47 语言码；勿用市场路径 jp、de —— Lighthouse 会报「未预料到的语言代码」 */
  const languages: Record<string, string> = {
    'x-default': `${SITE_URL}${suffix || '/'}`,
  };
  // 语言码从市场目录 defaultLanguage 推导，不再手工映射：
  // 旧版 HREFLANG_BY_SEGMENT 缺的段会兜底成 'en'，出现过 hrefLang="en" 指向 /pt 的 bug。
  const enabled = new Set(getEnabledLocalMarketCodes());
  for (const [code, entry] of Object.entries(MARKET_CATALOG)) {
    if (!enabled.has(code.toUpperCase())) continue;
    const lang = entry.defaultLanguage;
    const segment = entry.urlSegment;
    if (!lang || !segment) continue;
    // 同语言多市场（如 de/at）只能取一个；先出现者生效
    if (!languages[lang]) {
      languages[lang] = `${SITE_URL}/${segment}${suffix}`;
    }
  }
  return { languages };
}

export interface PageSeoOptions {
  titleKey?: string;
  /** string 或 Next Metadata title（含 absolute，避免 template 重复拼接） */
  title?: string | Metadata['title'];
  descriptionKey?: string;
  description?: string;
  pathSuffix?: string;
  params?: Record<string, string | number>;
  image?: string | null;
  imageAlt?: string;
  type?: 'website' | 'article' | 'product';
  noIndex?: boolean;
  keywords?: string[];
}

/** 统一构建各页 Metadata：title / description / OG / Twitter / canonical / keywords */
export async function buildPageMetadata(options: PageSeoOptions = {}): Promise<Metadata> {
  const market = await getServerMarketSegment();
  const lang = getMarketLanguageCode(market);
  const seoMarket = resolveSeoMarket(market);
  const copy = MARKET_SEO[seoMarket];

  const pathSuffix = options.pathSuffix ?? '';
  const suffix = pathSuffix.startsWith('/')
    ? pathSuffix
    : pathSuffix
      ? `/${pathSuffix}`
      : '';
  const canonicalPath = isDefaultMarket(market)
    ? suffix || '/'
    : `/${market}${suffix}`;
  const canonical = absoluteUrl(canonicalPath);

  const rawTitle: Metadata['title'] =
    options.title ??
    (options.titleKey
      ? translate(lang, options.titleKey, options.params)
      : copy.title);

  // 标题里已含品牌名时用 absolute，避免根 layout 的 `%s | {brand}` 再拼一次
  const title: Metadata['title'] =
    typeof rawTitle === 'string' && rawTitle.includes(SITE_NAME)
      ? { absolute: rawTitle }
      : rawTitle;

  const description = (
    options.description ??
    (options.descriptionKey
      ? translate(lang, options.descriptionKey, options.params)
      : copy.description)
  ).trim();

  const titleText =
    typeof rawTitle === 'string'
      ? rawTitle
      : rawTitle && typeof rawTitle === 'object' && 'absolute' in rawTitle && rawTitle.absolute
        ? String(rawTitle.absolute)
        : copy.title;

  const imageUrl = options.image
    ? absoluteUrl(options.image)
    : DEFAULT_OG_IMAGE;
  const keywords = options.keywords?.length ? options.keywords : copy.keywords;

  return {
    title,
    description: description || copy.description,
    keywords,
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: 'Shopping',
    applicationName: SITE_NAME,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
      languages: (await buildMarketAlternates(pathSuffix)).languages,
    },
    robots: options.noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    openGraph: {
      title: titleText,
      description: description || copy.description,
      url: canonical,
      siteName: SITE_NAME,
      locale: copy.ogLocale,
      type: options.type === 'article' ? 'article' : 'website',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: options.imageAlt ?? titleText,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: titleText,
      description: description || copy.description,
      images: [imageUrl],
    },
    other: {
      'geo.region': copy.geoRegion,
      'geo.placename': copy.geoPlacename,
    },
  };
}
