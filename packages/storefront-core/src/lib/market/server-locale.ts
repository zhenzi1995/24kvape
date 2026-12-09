import { cookies, headers } from 'next/headers';
import {
  DEFAULT_COUNTRY_CODE,
  DEFAULT_MARKET_SEGMENT,
  getChannelSlugFromMarketSegment,
  getChannelPlaceholderCountry,
  getCountryOrDefault,
  isValidMarketSegment,
  resolveLanguageForChannelAndCountry,
  type ChannelSlug,
  type LanguageCode,
} from '@/config/store.config';
import { LOCALE_COOKIE } from '@/lib/market/locale-cookies';
import { MARKET_HEADER } from '@/lib/market/market-path';
import { getStaticMarket, IS_STATIC_EXPORT } from '@/lib/static-export';

export { LOCALE_COOKIE };

export async function getServerMarketSegment(): Promise<string> {
  // 静态打包：构建期没有请求头，市场由构建参数决定
  if (IS_STATIC_EXPORT) return getStaticMarket();
  const headerStore = await headers();
  const fromHeader = headerStore.get(MARKET_HEADER);
  if (fromHeader && isValidMarketSegment(fromHeader)) {
    return fromHeader.toLowerCase();
  }
  return DEFAULT_MARKET_SEGMENT;
}

/** 国家随 URL 渠道走，不再依赖渠道/国家 cookie */
export async function getServerCountryCode(): Promise<string> {
  const channelSlug = await getServerChannelSlug();
  const placeholder = getChannelPlaceholderCountry(channelSlug);
  if (placeholder) return placeholder.code;
  return DEFAULT_COUNTRY_CODE;
}

export async function getServerChannelSlug(): Promise<ChannelSlug> {
  const market = await getServerMarketSegment();
  return getChannelSlugFromMarketSegment(market);
}

export async function getServerLanguageCode(): Promise<LanguageCode> {
  const channelSlug = await getServerChannelSlug();
  const countryCode = await getServerCountryCode();
  // 静态打包：没有 cookie，按市场默认语言（客户端挂载后再按用户偏好切换）
  const cookieLang = IS_STATIC_EXPORT
    ? undefined
    : (await cookies()).get(LOCALE_COOKIE.lang)?.value;
  const lang =
    cookieLang ?? getCountryOrDefault(countryCode).defaultLanguage;
  return resolveLanguageForChannelAndCountry(channelSlug, countryCode, lang);
}

export { DEFAULT_MARKET_SEGMENT };
