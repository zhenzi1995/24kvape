import { DEFAULT_MARKET_SEGMENT } from '@/config/store.config';
import { isDefaultMarket } from '@/lib/market/market-path';
import { BRAND } from '@/config/brand';

export const SALEOR_API_URL =
  BRAND.services.saleorApi;

export const LOGTO_ENDPOINT =
  BRAND.services.logtoEndpoint;

export const LOGTO_APP_ID =
  BRAND.services.logtoAppId;

export const CHATWOOT_BASE_URL =
  BRAND.services.chatwootBaseUrl;

export const CHATWOOT_WEBSITE_TOKEN =
  BRAND.services.chatwootToken;

/** 支付应用（COD / 银行转账）根地址，装好后填 */
export const COD_APP_URL = BRAND.services.codApp;

/** Stock 插件（真实仓存，用于关追踪后的缺货提示） */
export const STOCK_APP_URL = BRAND.services.stockApp;

export function getSiteUrl() {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

/** Logto OAuth 固定回调（Logto 控制台只注册一条 /user）；登录后由 JS 再跳各国路径 */
export function getLogtoRedirectUri(_market?: string) {
  if (process.env.NEXT_PUBLIC_LOGTO_REDIRECT_URI) {
    return process.env.NEXT_PUBLIC_LOGTO_REDIRECT_URI;
  }
  return `${getSiteUrl()}/user`;
}

export function getLogtoPostLogoutUri(market?: string) {
  if (process.env.NEXT_PUBLIC_LOGTO_POST_LOGOUT_URI) {
    return process.env.NEXT_PUBLIC_LOGTO_POST_LOGOUT_URI;
  }
  const m = market ?? DEFAULT_MARKET_SEGMENT;
  if (isDefaultMarket(m)) {
    return `${getSiteUrl()}/`;
  }
  return `${getSiteUrl()}/${m}`;
}
