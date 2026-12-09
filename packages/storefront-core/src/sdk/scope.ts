import {
  DEFAULT_COUNTRY_CODE,
  getChannelPlaceholderCountry,
  getChannelSlugFromMarketSegment,
  getCountryOrDefault,
  normalizeChannelSlug,
  resolveLanguageForChannelAndCountry,
  type ChannelSlug,
  type LanguageCode,
} from '@/config/store.config';
import { LOCALE_COOKIE } from '@/lib/market/locale-cookies';
import { getMarketFromPathname } from '@/lib/market/market-path';
import { readPersistedLanguage } from '@/lib/market/persist-locale';
import type { ResolvedScope, Scope } from './types';

/**
 * 静态站没有服务端，「当前渠道 / 语言」直接从浏览器读：
 * - 渠道只由 URL 前缀决定；
 * - 语言：cookie → localStorage → 该市场默认语言。
 */

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const hit = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : undefined;
}

export function currentChannel(): ChannelSlug {
  if (typeof window === 'undefined') return getChannelSlugFromMarketSegment('default');
  return getChannelSlugFromMarketSegment(getMarketFromPathname(window.location.pathname));
}

export function currentLanguage(channel: ChannelSlug = currentChannel()): LanguageCode {
  const countryCode = getChannelPlaceholderCountry(channel)?.code ?? DEFAULT_COUNTRY_CODE;
  const preferred =
    (readCookie(LOCALE_COOKIE.lang) as LanguageCode | undefined) ??
    readPersistedLanguage() ??
    getCountryOrDefault(countryCode).defaultLanguage;
  return resolveLanguageForChannelAndCountry(channel, countryCode, preferred);
}

/** 把可选的 channel / lang 补全成确定值 */
export function resolveScope(scope: Scope = {}): ResolvedScope {
  const explicit = scope.channel?.trim();
  return {
    channel: explicit ? normalizeChannelSlug(explicit) : currentChannel(),
    lang: scope.lang ?? currentLanguage(),
  };
}
