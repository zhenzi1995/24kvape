import { BRAND, brandify } from '@/config/brand';
/** 站点 SEO 常量 — 对标 Vape UK 等标杆站的标题/USP 结构 */

export const SITE_URL = BRAND.siteUrl;

export const SITE_NAME = BRAND.name;
export const SITE_LOGO_PATH = BRAND.logo.main;
export const DEFAULT_OG_IMAGE = `${SITE_URL}${BRAND.logo.main}`;

/** 首页/站点 SEO 市场段：已开启本地站 + 主站 default */
export type SeoMarket = 'default' | 'jp' | 'pl' | 'hu' | 'hr' | 'sk' | 'si';

const SEO_MARKET_SET = new Set<string>([
  'default',
  'jp',
  'pl',
  'hu',
  'hr',
  'sk',
  'si',
]);

export interface MarketSeoCopy {
  /** 竞品结构：品牌 | 配送/USP – 品类关键词 */
  title: string;
  titleTemplate: string;
  description: string;
  keywords: string[];
  ogLocale: string;
  geoRegion: string;
  geoPlacename: string;
  /** 首页可见 H1 */
  h1: string;
  /** 首页可抓取介绍文案（信息意图 + 交易意图） */
  intro: string;
}

/** 集合页关键词落地（主市场：欧洲 EN；JP 走日文） */
const COLLECTION_SEO_RAW: Record<
  string,
  {
    titleEn: string;
    titleJa: string;
    descEn: string;
    descJa: string;
    h1En: string;
    h1Ja: string;
    introEn: string;
    introJa: string;
    keywords: string[];
  }
> = {
  'huo-dong-cu-xiao': {
    titleEn: 'Best Sellers Disposable Vapes - Fast Delivery | {brand}',
    titleJa: '人気使い捨て電子タバコ・ベストセラー | {brand}',
    descEn:
      'Shop best-selling disposable vapes, kits and flavours at {brand} Europe. Verified reviews, secure checkout and fast delivery.',
    descJa:
      '{brand}の人気使い捨て電子タバコ・ベストセラー。人気フレーバーから選べ、認証レビューと迅速配送で安心購入。',
    h1En: 'Best Disposable Vapes & Best Sellers in Europe',
    h1Ja: '人気使い捨て電子タバコ・ベストセラー',
    introEn:
      'Browse {brand} Europe best sellers: authentic disposable vapes in popular flavours. Compare options, read verified reviews and buy vapes online with secure checkout.',
    introJa:
      '人気の使い捨て電子タバコ・ベストセラーをチェック。正規品フレーバーから選び、認証レビューと安心決済で購入できます。',
    keywords: [
      'best disposable vape Europe',
      'best sellers disposable vape',
      'buy disposable vapes online Europe',
      'disposable vapes Europe',
      'online vape shop Europe',
    ],
  },
  'jing-xuan-mang-he': {
    titleEn: 'Top Rated Disposables & Mystery Bundles - Fast Delivery | {brand}',
    titleJa: '高評価使い捨て電子タバコ・ミステリーバンドル | {brand}',
    descEn:
      'Top-rated disposable vapes and mystery bundles at {brand}. Authentic picks, verified reviews, secure checkout and fast delivery.',
    descJa:
      '高評価の使い捨て電子タバコとミステリーバンドル。コスパ良好の正規品を迅速配送。',
    h1En: 'Top Rated Disposable Vapes & Mystery Bundles',
    h1Ja: '高評価使い捨て電子タバコ・ミステリーバンドル',
    introEn:
      'Discover top-rated disposable vapes and mystery bundles at {brand} Europe. High-rated picks for flavour variety and value — shop online with clear product info.',
    introJa:
      '高評価の使い捨て電子タバコとミステリーバンドル。コスパとフレーバーのバリエーションを重視する方向け。',
    keywords: [
      'top rated disposable vape Europe',
      'mystery vape bundle Europe',
      'best disposable vapes Europe',
      'disposable vape deals Europe',
      'buy vapes online Europe',
    ],
  },
  'xian-huo-gong-ying': {
    titleEn: 'Local Warehouse Disposable Vapes - Fast Delivery | {brand}',
    titleJa: '迅速配送・国内倉庫の使い捨て電子タバコ | {brand}',
    descEn:
      'Local warehouse disposable vapes at {brand} Europe. Authentic stock, clear shipping options, verified reviews and fast delivery.',
    descJa:
      '国内倉庫発送の使い捨て電子タバコ。最短3日配送、正規在庫と安心決済でお届け。',
    h1En: 'Fast Delivery Disposable Vapes – Local Warehouse Europe',
    h1Ja: '迅速配送・国内倉庫の使い捨て電子タバコ',
    introEn:
      'Order disposable vapes from local warehouse stock for faster Europe delivery. Authentic products, verified reviews and secure checkout at {brand}.',
    introJa:
      '国内倉庫発送の使い捨て電子タバコ。正規在庫と安心決済で、迅速にお届けします。',
    keywords: [
      'fast delivery disposable vape Europe',
      'local warehouse vape Europe',
      'buy disposable vapes online Europe',
      'disposable vape shipping Europe',
      'online vape shop Europe',
    ],
  },
};
export const COLLECTION_SEO = brandify(COLLECTION_SEO_RAW);

import { HOME_SEO_BY_MARKET } from '@/lib/seo/home-seo';

/** 首页/站点默认 SEO：品牌词在前 + 核心词 + 地区词（对标 Aussie Vape Mart） */
export const MARKET_SEO: Record<SeoMarket, MarketSeoCopy> = {
  default: {
    ...HOME_SEO_BY_MARKET.default,
    ogLocale: 'en_US',
    geoRegion: 'EU',
    geoPlacename: 'Europe',
  },
  jp: {
    ...HOME_SEO_BY_MARKET.jp,
    ogLocale: 'ja_JP',
    geoRegion: 'JP',
    geoPlacename: 'Japan',
  },
  pl: {
    ...HOME_SEO_BY_MARKET.pl,
    ogLocale: 'pl_PL',
    geoRegion: 'PL',
    geoPlacename: 'Poland',
  },
  hu: {
    ...HOME_SEO_BY_MARKET.hu,
    ogLocale: 'hu_HU',
    geoRegion: 'HU',
    geoPlacename: 'Hungary',
  },
  hr: {
    ...HOME_SEO_BY_MARKET.hr,
    ogLocale: 'hr_HR',
    geoRegion: 'HR',
    geoPlacename: 'Croatia',
  },
  sk: {
    ...HOME_SEO_BY_MARKET.sk,
    ogLocale: 'sk_SK',
    geoRegion: 'SK',
    geoPlacename: 'Slovakia',
  },
  si: {
    ...HOME_SEO_BY_MARKET.si,
    ogLocale: 'sl_SI',
    geoRegion: 'SI',
    geoPlacename: 'Slovenia',
  },
};

export function resolveSeoMarket(market: string): SeoMarket {
  const m = market.toLowerCase();
  if (SEO_MARKET_SET.has(m)) return m as SeoMarket;
  return 'default';
}

export function absoluteUrl(path: string): string {
  if (!path) return SITE_URL;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getCollectionSeo(slug: string, market: string) {
  const entry = COLLECTION_SEO[slug];
  const isJa = resolveSeoMarket(market) === 'jp';
  if (!entry) return null;
  return {
    title: isJa ? entry.titleJa : entry.titleEn,
    description: isJa ? entry.descJa : entry.descEn,
    h1: isJa ? entry.h1Ja : entry.h1En,
    intro: isJa ? entry.introJa : entry.introEn,
    keywords: entry.keywords,
  };
}
