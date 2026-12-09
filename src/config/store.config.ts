/**
 * 商城渠道 / 国家 / 语言 / 物流配置
 * 规则：一国一渠、一渠一币（Saleor channel slug = `{国家码小写}-market`）
 *
 * 开本地站：改 markets.enabled.ts（目录在 markets.catalog.ts）
 */

import {
  ALL_LOCAL_MARKETS,
  GLOBAL_DESTINATION_SEED_ALL,
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  type CatalogLanguageCode,
} from '@/config/markets.catalog';
import {
  getEnabledLocalMarketCodes,
  isLocalMarketCodeEnabled,
} from '@/config/local-markets-runtime';
import { BRAND } from '@/config/brand';

export type LanguageCode = CatalogLanguageCode;

/**
 * 商品页「Details」长文（属性 details/text 或 SEO 详细描述）。
 * 主站暂隐藏，保持无详情版；要开时改 true。
 */
export const SHOW_PDP_RICH_DETAILS = false;

// ---------------------------------------------------------------------------
// 渠道 URL 段（浏览器可见：/de、/hu、/jp …）；全球无前缀 → default
// ---------------------------------------------------------------------------

/** 目录内全部本地站 URL 段；是否对外开站由插件/默认开关控制 */
export const CHANNEL_URL_SEGMENTS = ALL_LOCAL_MARKETS.map((m) => m.urlSegment);

export type ChannelUrlSegment = (typeof CHANNEL_URL_SEGMENTS)[number];
export type ChannelSlug = 'hub-market' | `${string}-market`;

export interface CarrierConfig {
  name: string;
  trackingUrl?: string;
}

export interface NavCollectionConfig {
  /** 前台导航显示名 */
  label: string;
  /** Saleor Collection slug */
  collectionSlug: string;
}

export interface ChannelConfig {
  slug: ChannelSlug;
  /** 渠道显示名 */
  name: string;
  siteLabel: string;
  defaultCountryCode: string;
  defaultLanguage: LanguageCode;
  /** 该渠道可用语言（从 STORE_LANGUAGES 中选取） */
  languages: LanguageCode[];
}

function channelSlugFromSegment(segment: string): ChannelSlug {
  return `${segment}-market`;
}

const DEFAULT_NAV: NavCollectionConfig[] = [
  { label: '畅销商品', collectionSlug: 'huo-dong-cu-xiao' },
  { label: '5星好评', collectionSlug: 'jing-xuan-mang-he' },
  { label: '本地仓库', collectionSlug: 'xian-huo-gong-ying' },
];

/** 国际站语言列表占位；实际可选语言见 getLanguagesForChannelAndCountry（跟已开本地站走） */
function buildGlobalLanguages(): LanguageCode[] {
  return ['en'];
}

function buildStoreChannels(): Record<ChannelSlug, ChannelConfig> {
  const channels = {
    'hub-market': {
      slug: 'hub-market' as const,
      name: 'Store',
      siteLabel: `${BRAND.name} Store`,
      defaultCountryCode: 'GLOBAL',
      defaultLanguage: 'en' as LanguageCode,
      languages: buildGlobalLanguages(),
    },
  } as Record<ChannelSlug, ChannelConfig>;

  for (const m of ALL_LOCAL_MARKETS) {
    const slug = channelSlugFromSegment(m.urlSegment);
    const langs: LanguageCode[] =
      m.defaultLanguage === 'en' ? ['en'] : [m.defaultLanguage, 'en'];
    channels[slug] = {
      slug,
      name: m.channelName,
      siteLabel: m.siteLabel,
      defaultCountryCode: m.code,
      defaultLanguage: m.defaultLanguage,
      languages: langs,
    };
  }
  return channels;
}

export const STORE_CHANNELS: Record<ChannelSlug, ChannelConfig> = buildStoreChannels();

export const DEFAULT_CHANNEL_SLUG: ChannelSlug = 'hub-market';

/** 首页盲盒区：Saleor Collection slug（退货/存货盲盒系列） */
export const MYSTERY_BUNDLE_COLLECTION_SLUG = 'jing-xuan-mang-he';

// ---------------------------------------------------------------------------
// 头部导航系列（映射 Saleor Collection slug，按渠道配置）
// ---------------------------------------------------------------------------

export const STORE_NAV_COLLECTIONS: Record<ChannelSlug, NavCollectionConfig[]> =
  Object.fromEntries(
    (Object.keys(STORE_CHANNELS) as ChannelSlug[]).map((slug) => [
      slug,
      DEFAULT_NAV,
    ]),
  ) as Record<ChannelSlug, NavCollectionConfig[]>;

/** 头部导航三个 Saleor Collection slug（商品由前台规则自动筛选排序） */
export const NAV_COLLECTION_SLUGS = {
  bestSellers: 'huo-dong-cu-xiao',
  topRated: 'jing-xuan-mang-he',
  localWarehouse: 'xian-huo-gong-ying',
} as const;

export type NavCollectionSlug =
  (typeof NAV_COLLECTION_SLUGS)[keyof typeof NAV_COLLECTION_SLUGS];

export function isAutoNavCollectionSlug(slug: string): slug is NavCollectionSlug {
  return Object.values(NAV_COLLECTION_SLUGS).includes(slug as NavCollectionSlug);
}

// ---------------------------------------------------------------------------
// 产品卡片字段（Saleor 属性 slug / metadata key）
// ---------------------------------------------------------------------------

export const PRODUCT_CARD_ATTR = {
  /** 亮点标签，值用半角逗号 , 分隔 */
  highlights: 'feature',
} as const;

export const PRODUCT_CARD_META = {
  /** 标题旁配送标签，如「3日达」 */
  deliveryTag: 'delivery_tag',
  /** 划线原价 */
  compareAtPrice: 'compare_at_price',
  /** 已售件数 */
  soldCount: 'sold_count',
  /** 评价数量（显示在星级旁） */
  reviewCount: 'review_count',
  /** 口碑摘要，如「91%味道正」 */
  reviewSummary: 'review_summary',
  /**
   * 信任标签开关，逗号分隔的 token，控制详情页价格上方那排标签的显示。
   * 可选 token：cod, online, quality, local, taxfree, fastdelivery
   * 留空/不设置 = 全部显示（保持旧行为）。
   */
  trustTags: 'trust_tags',
} as const;

// ---------------------------------------------------------------------------
// 语言（主列表；各渠道通过 languages 字段引用子集）
// ---------------------------------------------------------------------------

export interface LanguageConfig {
  code: LanguageCode;
  label: string;
}

export const STORE_LANGUAGES: Record<LanguageCode, LanguageConfig> =
  Object.fromEntries(
    LANGUAGE_CODES.map((code) => [
      code,
      { code, label: LANGUAGE_LABELS[code] },
    ]),
  ) as Record<LanguageCode, LanguageConfig>;

// ---------------------------------------------------------------------------
// 国家 / 地区（选择后自动映射到对应渠道）
// ---------------------------------------------------------------------------

export interface CountryConfig {
  code: string;
  /** URL 首段，如 jp、de（小写 ISO 国家码） */
  urlSegment: string;
  name: string;
  nameEn: string;
  /** 本国语国名（切换器固定展示） */
  nameNative: string;
  channelSlug: ChannelSlug;
  currency: string;
  currencySymbol: string;
  carrier: CarrierConfig;
  flagColors: [string, string, string?];
  isCircle?: boolean;
  /** 三色旗：horizontal 横条（默认）/ vertical 竖条 */
  flagStripes?: 'horizontal' | 'vertical';
  /** 该国家默认语言（须在所属渠道 languages 内） */
  defaultLanguage: LanguageCode;
}

export const STORE_COUNTRIES: CountryConfig[] = [
  {
    code: 'GLOBAL',
    urlSegment: 'global',
    name: 'Worldwide',
    nameEn: 'Worldwide',
    nameNative: 'Worldwide',
    channelSlug: 'hub-market',
    currency: 'USD',
    currencySymbol: '$',
    carrier: { name: '—' },
    flagColors: ['#002868', '#fff', '#bf0a30'],
    defaultLanguage: 'en',
  },
  ...ALL_LOCAL_MARKETS.map((m) => ({
    code: m.code,
    urlSegment: m.urlSegment,
    name: m.name,
    nameEn: m.nameEn,
    nameNative: m.nameNative,
    channelSlug: channelSlugFromSegment(m.urlSegment),
    currency: m.currency,
    currencySymbol: m.currencySymbol,
    carrier: m.carrier,
    flagColors: m.flagColors,
    isCircle: m.isCircle,
    flagStripes: m.flagStripes,
    defaultLanguage: m.defaultLanguage,
  })),
];

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------

export function getChannel(slug: string): ChannelConfig {
  const normalized = normalizeChannelSlug(slug);
  return STORE_CHANNELS[normalized] ?? STORE_CHANNELS[DEFAULT_CHANNEL_SLUG];
}

/** 旧 cookie / 环境变量兼容 */
export function normalizeChannelSlug(slug: string): ChannelSlug {
  // 已下线渠道统一回落到全球站
  if (slug === 'global-market' || slug === 'international' || slug === 'eu-market' || slug === 'de-market') {
    return DEFAULT_CHANNEL_SLUG;
  }
  if (slug in STORE_CHANNELS) return slug as ChannelSlug;
  return DEFAULT_CHANNEL_SLUG;
}

export function getCountry(code: string): CountryConfig | undefined {
  const normalized = code === 'EU' ? 'DE' : code;
  return STORE_COUNTRIES.find((c) => c.code === normalized);
}

export function getCountryOrDefault(code: string): CountryConfig {
  return getCountry(code) ?? getCountry(DEFAULT_COUNTRY_CODE)!;
}

export function getLanguage(code: string): LanguageConfig {
  return (
    STORE_LANGUAGES[code as LanguageCode] ??
    STORE_LANGUAGES[STORE_CHANNELS[DEFAULT_CHANNEL_SLUG].defaultLanguage]
  );
}

export function getLanguagesForChannel(channelSlug: ChannelSlug): LanguageConfig[] {
  const channel = STORE_CHANNELS[channelSlug];
  return channel.languages.map((code) => STORE_LANGUAGES[code]);
}

/**
 * 各渠道可选语言（跟已开渠道走）：
 * - 默认 Store：仅 English（聚合站零售渠道）
 * - 国家渠道：本土语 + English；默认本土语
 */
export function getLanguagesForChannelAndCountry(
  channelSlug: ChannelSlug,
  _countryCode: string,
): LanguageConfig[] {
  const channel = STORE_CHANNELS[channelSlug] ?? STORE_CHANNELS[DEFAULT_CHANNEL_SLUG];

  if (channelSlug === 'hub-market') {
    // 默认 Store 只留英文；已开本地站的语言只在对应国家渠道里选
    return [STORE_LANGUAGES.en].filter(Boolean);
  }

  const langs = channel.languages
    .map((code) => STORE_LANGUAGES[code])
    .filter(Boolean);

  // 国家渠道：本土语在前，英文在后
  const local = langs.find((l) => l.code === channel.defaultLanguage);
  const en = langs.find((l) => l.code === 'en');
  if (local && en && local.code !== en.code) return [local, en];
  if (local) return [local];
  if (en) return [en];
  return langs;
}

/** App Router [market] 合法段 */
export const MARKET_SEGMENTS = ['default', 'global', ...CHANNEL_URL_SEGMENTS] as const;
export type MarketSegment = (typeof MARKET_SEGMENTS)[number];

export function isChannelUrlSegment(segment: string): boolean {
  return CHANNEL_URL_SEGMENTS.includes(segment.toLowerCase());
}

export function isValidMarketSegment(segment: string): boolean {
  return (MARKET_SEGMENTS as readonly string[]).includes(segment.toLowerCase());
}

export function getChannelSlugFromMarketSegment(segment: string): ChannelSlug {
  const lower = segment.toLowerCase();
  if (lower === 'eu') return DEFAULT_CHANNEL_SLUG;
  if (lower === 'default' || lower === 'global') return 'hub-market';
  if (isChannelUrlSegment(lower)) {
    return channelSlugFromSegment(lower);
  }
  return 'hub-market';
}

export function marketSegmentFromChannelSlug(slug: ChannelSlug): MarketSegment {
  if (slug === 'hub-market') return DEFAULT_MARKET_SEGMENT;
  const segment = slug.replace(/-market$/, '');
  if (isChannelUrlSegment(segment)) return segment as MarketSegment;
  return DEFAULT_MARKET_SEGMENT;
}

/** 已无「旧国家 URL」：国家码本身即渠道前缀，保留空实现兼容调用 */
export function getCountryByLegacyUrlSegment(
  _segment: string,
): CountryConfig | undefined {
  return undefined;
}

export function getChannelForCountry(countryCode: string): ChannelConfig {
  const country = getCountryOrDefault(countryCode);
  return getChannel(country.channelSlug);
}

/** 渠道默认国家（一国一渠时即该国） */
export function getChannelPlaceholderCountry(
  channelSlug: ChannelSlug,
): CountryConfig | undefined {
  if (channelSlug === 'hub-market') return getCountry('GLOBAL');
  return STORE_COUNTRIES.find(
    (c) => c.channelSlug === channelSlug && c.code !== 'GLOBAL',
  );
}

function toGlobalDestinationCountry(c: {
  code: string;
  nameEn: string;
}): CountryConfig {
  return {
    code: c.code,
    urlSegment: c.code.toLowerCase(),
    name: c.nameEn,
    nameEn: c.nameEn,
    nameNative: c.nameEn,
    channelSlug: 'hub-market',
    currency: 'USD',
    currencySymbol: '$',
    carrier: { name: '—' },
    flagColors: ['#444', '#fff'],
    defaultLanguage: 'en',
  };
}

/**
 * 国际站（hub-market）可收货的国家。
 * 已开本地站的国家不在此列：这些国家必须去本地站下单。
 */
export function getGlobalDestinationCountries(): CountryConfig[] {
  return GLOBAL_DESTINATION_SEED_ALL.filter(
    (c) => !isLocalMarketCodeEnabled(c.code),
  ).map(toGlobalDestinationCountry);
}

/** 有自己本地渠道且已开启的国家（不含国际占位 GLOBAL） */
export function getLocalMarketCountries(): CountryConfig[] {
  const enabled = new Set(getEnabledLocalMarketCodes());
  return STORE_COUNTRIES.filter(
    (c) => c.code !== 'GLOBAL' && enabled.has(c.code),
  );
}

/** 若该国家有自己的本地渠道且已开启，返回其配置 */
export function getLocalMarketCountry(countryCode: string): CountryConfig | undefined {
  const code = countryCode?.trim().toUpperCase();
  if (!code || !isLocalMarketCodeEnabled(code)) return undefined;
  return STORE_COUNTRIES.find((c) => c.code === code);
}

/** URL 市场段是否已对前台开放 */
export function isMarketSegmentEnabled(segment: string): boolean {
  const lower = segment.toLowerCase();
  if (lower === 'default' || lower === 'global') return true;
  const hit = ALL_LOCAL_MARKETS.find((m) => m.urlSegment === lower);
  if (!hit) return false;
  return isLocalMarketCodeEnabled(hit.code);
}

/** 地址/结账用：排除渠道占位码，只保留真实 ISO 国家 */
export function getShippingCountryOptions(channelSlug: ChannelSlug): CountryConfig[] {
  if (channelSlug === 'hub-market') {
    return getGlobalDestinationCountries();
  }
  return STORE_COUNTRIES.filter(
    (c) => c.channelSlug === channelSlug && c.code !== 'GLOBAL',
  );
}

/** 账户地址簿用：国际站下允许保存所有国家的地址（结账时再按渠道拦截） */
export function getAddressBookCountryOptions(channelSlug: ChannelSlug): CountryConfig[] {
  if (channelSlug === 'hub-market') {
    return [...getGlobalDestinationCountries(), ...getLocalMarketCountries()];
  }
  return getShippingCountryOptions(channelSlug);
}

/** 该国家是否可由当前渠道发货 */
export function isShippingCountryAllowedForChannel(
  channelSlug: ChannelSlug,
  countryCode: string,
): boolean {
  const code = countryCode?.trim().toUpperCase();
  if (!code || code === 'EU') return false;
  return getShippingCountryOptions(channelSlug).some((c) => c.code === code);
}

/** 将渠道默认入口解析为可配送的真实国家码 */
export function resolveShippingCountryCode(regionOrCountryCode: string): string {
  if (regionOrCountryCode === 'GLOBAL') {
    return 'US';
  }
  if (regionOrCountryCode === 'EU') {
    return 'DE';
  }
  return regionOrCountryCode;
}

export const DEFAULT_COUNTRY_CODE =
  STORE_CHANNELS[DEFAULT_CHANNEL_SLUG].defaultCountryCode;

export const DEFAULT_LANGUAGE_CODE: LanguageCode =
  STORE_CHANNELS[DEFAULT_CHANNEL_SLUG].defaultLanguage;

export const DEFAULT_MARKET_SEGMENT: MarketSegment = 'default';

/** 校验语言是否属于某渠道+国家，否则回退到国家默认语言 */
export function resolveLanguageForChannelAndCountry(
  channelSlug: ChannelSlug,
  countryCode: string,
  languageCode: string,
): LanguageCode {
  const allowed = getLanguagesForChannelAndCountry(channelSlug, countryCode).map(
    (l) => l.code,
  );
  if (allowed.includes(languageCode as LanguageCode)) {
    return languageCode as LanguageCode;
  }
  return getCountryOrDefault(countryCode).defaultLanguage;
}

/** @deprecated 请用 resolveLanguageForChannelAndCountry */
export function resolveLanguageForChannel(
  channelSlug: ChannelSlug,
  languageCode: string,
): LanguageCode {
  const channel = STORE_CHANNELS[channelSlug];
  if (channel.languages.includes(languageCode as LanguageCode)) {
    return languageCode as LanguageCode;
  }
  return channel.defaultLanguage;
}

/** 切换国家时推荐的语言（切换地区时应用渠道默认语言） */
export function resolveLanguageForCountry(
  countryCode: string,
  currentLanguage?: string,
): LanguageCode {
  const country = getCountryOrDefault(countryCode);

  if (!currentLanguage) {
    return country.defaultLanguage;
  }

  const allowed = getLanguagesForChannelAndCountry(
    country.channelSlug,
    countryCode,
  ).map((l) => l.code);
  if (allowed.includes(currentLanguage as LanguageCode)) {
    return currentLanguage as LanguageCode;
  }
  return country.defaultLanguage;
}
