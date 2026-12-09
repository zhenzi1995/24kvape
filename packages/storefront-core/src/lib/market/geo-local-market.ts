import { getLocalMarketCountry, type CountryConfig } from '@/config/store.config';
import { buildTimezoneToCountry } from '@/config/markets.catalog';
import { getEnabledLocalMarketCodes } from '@/config/local-markets-runtime';

/**
 * IP 探测失败时的兜底（本机开发、部分 VPN）：用浏览器时区猜本地站。
 * 只覆盖已上线的本地渠道，宁可不推，不强推错国。
 */
/** 从浏览器时区推断本地站国家；无法判断则 null */
export function localMarketFromTimezone(): CountryConfig | null {
  if (typeof Intl === 'undefined') return null;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const map = buildTimezoneToCountry(getEnabledLocalMarketCodes());
    const code = tz ? map[tz] : undefined;
    return code ? getLocalMarketCountry(code) ?? null : null;
  } catch {
    return null;
  }
}
