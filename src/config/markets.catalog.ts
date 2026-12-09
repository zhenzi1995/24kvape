import { brandify } from '@/config/brand';
/**
 * 本地市场目录 + 语言包元数据
 * 新增国家：在此加一条定义，再把国家码写入 markets.enabled.ts
 */

import { ENABLED_LOCAL_MARKET_CODES } from '@/config/markets.enabled';

/** 有前台文案/可映射 Saleor 的语言（含尚未开市场的预留） */
export const LANGUAGE_CODES = [
  'en',
  'ja',
  'pl',
  'hu',
  'hr',
  'sk',
  'sl',
  'de',
  'fr',
  'es',
  'pt',
  'it',
  'cs',
  'ro',
  'bg',
] as const;

export type CatalogLanguageCode = (typeof LANGUAGE_CODES)[number];

export type MarketCatalogEntry = {
  code: string;
  /** URL 段 / 渠道前缀，小写 ISO */
  urlSegment: string;
  name: string;
  nameEn: string;
  nameNative: string;
  currency: string;
  currencySymbol: string;
  carrier: { name: string; trackingUrl?: string };
  flagColors: [string, string, string?];
  isCircle?: boolean;
  /** 三色旗条纹方向；默认横条。意/法等竖条国旗设 vertical */
  flagStripes?: 'horizontal' | 'vertical';
  defaultLanguage: CatalogLanguageCode;
  channelName: string;
  siteLabel: string;
  /** 包邮探测地址 */
  freeShippingProbe: {
    country: string;
    countryArea?: string;
    city: string;
    postalCode: string;
  };
  /** 时区 → 本地站兜底 */
  timezones?: string[];
};

export const LANGUAGE_LABELS: Record<CatalogLanguageCode, string> = {
  en: 'English',
  ja: '日本語',
  pl: 'Polski',
  hu: 'Magyar',
  hr: 'Hrvatski',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  pt: 'Português',
  it: 'Italiano',
  cs: 'Čeština',
  ro: 'Română',
  bg: 'Български',
};

/**
 * Saleor Translations 主码 → 备选。
 * 必须是当前后端 LanguageCodeEnum 里真实存在的值，否则 GraphQL 会直接 HTTP 400。
 * 本实例已开：EN / JA / PL / HU / HR_HR / SK_SK / SL_SI（其余语言未启用勿写进 fallbacks）。
 */
export const SALEOR_LANGUAGE_MAP: Record<
  CatalogLanguageCode,
  { primary: string; fallbacks?: string[] }
> = {
  en: { primary: 'EN', fallbacks: [] },
  ja: { primary: 'JA', fallbacks: [] },
  pl: { primary: 'PL', fallbacks: [] },
  hu: { primary: 'HU', fallbacks: [] },
  hr: { primary: 'HR_HR', fallbacks: [] },
  sk: { primary: 'SK_SK', fallbacks: [] },
  sl: { primary: 'SL_SI', fallbacks: [] },
  // 下列语言后端尚未启用；先落到 EN，避免 EN_US / DE_DE 等无效枚举刷 400
  de: { primary: 'EN', fallbacks: [] },
  fr: { primary: 'EN', fallbacks: [] },
  es: { primary: 'EN', fallbacks: [] },
  pt: { primary: 'EN', fallbacks: [] },
  it: { primary: 'EN', fallbacks: [] },
  cs: { primary: 'EN', fallbacks: [] },
  ro: { primary: 'EN', fallbacks: [] },
  bg: { primary: 'EN', fallbacks: [] },
};

export const LOGTO_UI_LOCALE_MAP: Record<CatalogLanguageCode, string> = {
  en: 'en',
  ja: 'ja',
  pl: 'pl-PL',
  hu: 'hu',
  hr: 'hr',
  sk: 'sk',
  sl: 'sl',
  de: 'de',
  fr: 'fr',
  es: 'es',
  pt: 'pt-PT',
  it: 'it',
  cs: 'cs',
  ro: 'ro',
  bg: 'bg',
};

/** 全量目录；是否上线由 markets.enabled.ts 控制 */
const MARKET_CATALOG_RAW: Record<string, MarketCatalogEntry> = {
  JP: {
    code: 'JP',
    urlSegment: 'jp',
    name: '日本',
    nameEn: 'Japan',
    nameNative: '日本',
    currency: 'JPY',
    currencySymbol: '¥',
    carrier: { name: '佐川急便' },
    flagColors: ['#fff', '#bc002d'],
    isCircle: true,
    defaultLanguage: 'ja',
    channelName: '日本',
    siteLabel: '{brand} Japan',
    freeShippingProbe: {
      country: 'JP',
      countryArea: '東京都',
      city: 'Chiyoda',
      postalCode: '1000001',
    },
    timezones: ['Asia/Tokyo'],
  },
  PL: {
    code: 'PL',
    urlSegment: 'pl',
    name: '波兰',
    nameEn: 'Poland',
    nameNative: 'Polska',
    currency: 'PLN',
    currencySymbol: 'zł',
    carrier: { name: 'Inpost (PL)' },
    flagColors: ['#fff', '#dc143c'],
    defaultLanguage: 'pl',
    channelName: '波兰',
    siteLabel: '{brand} Poland',
    freeShippingProbe: {
      country: 'PL',
      city: 'Warszawa',
      postalCode: '00-001',
    },
    timezones: ['Europe/Warsaw'],
  },
  HU: {
    code: 'HU',
    urlSegment: 'hu',
    name: '匈牙利',
    nameEn: 'Hungary',
    nameNative: 'Magyarország',
    currency: 'HUF',
    currencySymbol: 'Ft',
    carrier: { name: 'Express One' },
    flagColors: ['#ce2939', '#fff', '#477050'],
    defaultLanguage: 'hu',
    channelName: '匈牙利',
    siteLabel: '{brand} Hungary',
    freeShippingProbe: {
      country: 'HU',
      city: 'Budapest',
      postalCode: '1011',
    },
    timezones: ['Europe/Budapest'],
  },
  HR: {
    code: 'HR',
    urlSegment: 'hr',
    name: '克罗地亚',
    nameEn: 'Croatia',
    nameNative: 'Hrvatska',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'GLS (Croatia)' },
    flagColors: ['#ff0000', '#fff', '#171796'],
    defaultLanguage: 'hr',
    channelName: '克罗地亚',
    siteLabel: '{brand} Croatia',
    freeShippingProbe: {
      country: 'HR',
      city: 'Zagreb',
      postalCode: '10000',
    },
    timezones: ['Europe/Zagreb'],
  },
  SK: {
    code: 'SK',
    urlSegment: 'sk',
    name: '斯洛伐克',
    nameEn: 'Slovakia',
    nameNative: 'Slovensko',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'GLS (SK)' },
    flagColors: ['#fff', '#0b4ea2', '#ee1c25'],
    defaultLanguage: 'sk',
    channelName: '斯洛伐克',
    siteLabel: '{brand} Slovakia',
    freeShippingProbe: {
      country: 'SK',
      city: 'Bratislava',
      postalCode: '81101',
    },
    timezones: ['Europe/Bratislava'],
  },
  SI: {
    code: 'SI',
    urlSegment: 'si',
    name: '斯洛文尼亚',
    nameEn: 'Slovenia',
    nameNative: 'Slovenija',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'GLS (SI)' },
    flagColors: ['#fff', '#005da4', '#ff0000'],
    defaultLanguage: 'sl',
    channelName: '斯洛文尼亚',
    siteLabel: '{brand} Slovenia',
    freeShippingProbe: {
      country: 'SI',
      city: 'Ljubljana',
      postalCode: '1000',
    },
    timezones: ['Europe/Ljubljana'],
  },
  AT: {
    code: 'AT',
    urlSegment: 'at',
    name: '奥地利',
    nameEn: 'Austria',
    nameNative: 'Österreich',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'GLS' },
    flagColors: ['#ed2939', '#fff', '#ed2939'],
    defaultLanguage: 'de',
    channelName: '奥地利',
    siteLabel: '{brand} Austria',
    freeShippingProbe: {
      country: 'AT',
      city: 'Wien',
      postalCode: '1010',
    },
    timezones: ['Europe/Vienna'],
  },
  BG: {
    code: 'BG',
    urlSegment: 'bg',
    name: '保加利亚',
    nameEn: 'Bulgaria',
    nameNative: 'България',
    currency: 'BGN',
    currencySymbol: 'лв',
    carrier: {
      name: 'Sameday-BG',
      trackingUrl: 'https://www.17track.net/bg/carriers/sameday-bg',
    },
    flagColors: ['#fff', '#00966e', '#d62612'],
    defaultLanguage: 'bg',
    channelName: '保加利亚',
    siteLabel: '{brand} Bulgaria',
    freeShippingProbe: {
      country: 'BG',
      city: 'Sofia',
      postalCode: '1000',
    },
    timezones: ['Europe/Sofia'],
  },
  DE: {
    code: 'DE',
    urlSegment: 'de',
    name: '德国',
    nameEn: 'Germany',
    nameNative: 'Deutschland',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'DHL' },
    flagColors: ['#000', '#dd0000', '#ffce00'],
    defaultLanguage: 'de',
    channelName: '德国',
    siteLabel: '{brand} Germany',
    freeShippingProbe: {
      country: 'DE',
      city: 'Berlin',
      postalCode: '10115',
    },
    timezones: ['Europe/Berlin'],
  },
  CZ: {
    code: 'CZ',
    urlSegment: 'cz',
    name: '捷克',
    nameEn: 'Czech Republic',
    nameNative: 'Česko',
    currency: 'CZK',
    currencySymbol: 'Kč',
    carrier: { name: 'WEDO' },
    flagColors: ['#fff', '#d7141a', '#11457e'],
    defaultLanguage: 'cs',
    channelName: '捷克',
    siteLabel: '{brand} Czechia',
    freeShippingProbe: {
      country: 'CZ',
      city: 'Praha',
      postalCode: '11000',
    },
    timezones: ['Europe/Prague'],
  },
  RO: {
    code: 'RO',
    urlSegment: 'ro',
    name: '罗马尼亚',
    nameEn: 'Romania',
    nameNative: 'România',
    currency: 'RON',
    currencySymbol: 'lei',
    carrier: { name: 'Sameday (RO)' },
    flagColors: ['#002b7f', '#fcd116', '#ce1126'],
    flagStripes: 'vertical',
    defaultLanguage: 'ro',
    channelName: '罗马尼亚',
    siteLabel: '{brand} Romania',
    freeShippingProbe: {
      country: 'RO',
      city: 'București',
      postalCode: '010011',
    },
    timezones: ['Europe/Bucharest'],
  },
  IT: {
    code: 'IT',
    urlSegment: 'it',
    name: '意大利',
    nameEn: 'Italy',
    nameNative: 'Italia',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'GLS (IT)' },
    flagColors: ['#009246', '#fff', '#ce2b37'],
    flagStripes: 'vertical',
    defaultLanguage: 'it',
    channelName: '意大利',
    siteLabel: '{brand} Italy',
    freeShippingProbe: {
      country: 'IT',
      city: 'Roma',
      postalCode: '00118',
    },
    timezones: ['Europe/Rome'],
  },
  ES: {
    code: 'ES',
    urlSegment: 'es',
    name: '西班牙',
    nameEn: 'Spain',
    nameNative: 'España',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'CTT Express' },
    flagColors: ['#c60b1e', '#ffc400', '#c60b1e'],
    defaultLanguage: 'es',
    channelName: '西班牙',
    siteLabel: '{brand} Spain',
    freeShippingProbe: {
      country: 'ES',
      city: 'Madrid',
      postalCode: '28001',
    },
    timezones: ['Europe/Madrid'],
  },
  PT: {
    code: 'PT',
    urlSegment: 'pt',
    name: '葡萄牙',
    nameEn: 'Portugal',
    nameNative: 'Portugal',
    currency: 'EUR',
    currencySymbol: '€',
    carrier: { name: 'CTT Express' },
    flagColors: ['#006600', '#ff0000'],
    defaultLanguage: 'pt',
    channelName: '葡萄牙',
    siteLabel: '{brand} Portugal',
    freeShippingProbe: {
      country: 'PT',
      city: 'Lisboa',
      postalCode: '1000-001',
    },
    timezones: ['Europe/Lisbon'],
  },
};
export const MARKET_CATALOG = brandify(MARKET_CATALOG_RAW);

function assertDefaultEnabledInCatalog() {
  for (const code of ENABLED_LOCAL_MARKET_CODES) {
    if (!MARKET_CATALOG[code]) {
      throw new Error(
        `[markets] ENABLED_LOCAL_MARKET_CODES 含「${code}」，但 markets.catalog 无此定义`,
      );
    }
  }
}
assertDefaultEnabledInCatalog();

/** 目录内全部本地市场（路由/渠道定义用；是否对外展示看开关） */
export const ALL_LOCAL_MARKETS: MarketCatalogEntry[] = Object.keys(
  MARKET_CATALOG,
).map((code) => MARKET_CATALOG[code]);

/** 代码默认开启的市场（插件未覆盖时） */
export const DEFAULT_ENABLED_MARKETS: MarketCatalogEntry[] =
  ENABLED_LOCAL_MARKET_CODES.map((code) => MARKET_CATALOG[code]);

/** 国际站可收货种子（全量）；调用方再按本地站开关过滤 */
export const GLOBAL_DESTINATION_SEED_ALL: Array<{ code: string; nameEn: string }> =
  [
    { code: 'US', nameEn: 'United States' },
    { code: 'GB', nameEn: 'United Kingdom' },
    { code: 'CA', nameEn: 'Canada' },
    { code: 'AU', nameEn: 'Australia' },
    { code: 'NZ', nameEn: 'New Zealand' },
    { code: 'CH', nameEn: 'Switzerland' },
    { code: 'NO', nameEn: 'Norway' },
    { code: 'AE', nameEn: 'United Arab Emirates' },
    { code: 'SG', nameEn: 'Singapore' },
    { code: 'HK', nameEn: 'Hong Kong' },
    { code: 'DE', nameEn: 'Germany' },
    { code: 'AT', nameEn: 'Austria' },
    { code: 'IT', nameEn: 'Italy' },
    { code: 'ES', nameEn: 'Spain' },
    { code: 'PT', nameEn: 'Portugal' },
    { code: 'CZ', nameEn: 'Czech Republic' },
    { code: 'SK', nameEn: 'Slovakia' },
    { code: 'SI', nameEn: 'Slovenia' },
    { code: 'HR', nameEn: 'Croatia' },
    { code: 'RO', nameEn: 'Romania' },
    { code: 'BG', nameEn: 'Bulgaria' },
  ];

export function buildTimezoneToCountry(
  enabledCodes: readonly string[] = ENABLED_LOCAL_MARKET_CODES,
): Record<string, string> {
  const wanted = new Set(enabledCodes.map((c) => c.toUpperCase()));
  const map: Record<string, string> = {};
  for (const m of ALL_LOCAL_MARKETS) {
    if (!wanted.has(m.code)) continue;
    for (const tz of m.timezones ?? []) {
      map[tz] = m.code;
    }
  }
  return map;
}

