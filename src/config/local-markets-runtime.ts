/**
 * 本地市场开关运行时覆盖（由 Stock 扩展 storefront-config 写入）。
 * null = 未从插件拉到配置，用 markets.enabled.ts 默认。
 */
import { ENABLED_LOCAL_MARKET_CODES } from '@/config/markets.enabled';
import { MARKET_CATALOG } from '@/config/markets.catalog';

let runtimeEnabledCodes: string[] | null = null;

export function setRuntimeEnabledLocalMarkets(codes: string[] | null): void {
  if (codes == null) {
    runtimeEnabledCodes = null;
    return;
  }
  const wanted = new Set(codes.map((c) => c.toUpperCase()));
  runtimeEnabledCodes = Object.keys(MARKET_CATALOG).filter((code) =>
    wanted.has(code),
  );
}

export function getEnabledLocalMarketCodes(): string[] {
  if (runtimeEnabledCodes !== null) return runtimeEnabledCodes;
  return [...ENABLED_LOCAL_MARKET_CODES];
}

export function isLocalMarketCodeEnabled(countryCode: string): boolean {
  const code = countryCode?.trim().toUpperCase();
  if (!code) return false;
  return getEnabledLocalMarketCodes().includes(code);
}

