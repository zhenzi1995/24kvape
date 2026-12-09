import { localizePath } from '@/lib/market/market-path';
import { brandKey } from '@/config/brand';

/** 登录前写入市场；OAuth 固定回到 /user 后再按 redirect 跳转 */
const POST_LOGIN_MARKET_KEY = brandKey('post-login-market');
const POST_LOGIN_REDIRECT_KEY = brandKey('post-login-redirect');

export function savePostLoginMarket(market: string) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(POST_LOGIN_MARKET_KEY, market.toLowerCase());
}

function readPostLoginRedirect(fallbackMarket: string): string {
  if (typeof window === 'undefined') {
    return localizePath('/user', fallbackMarket);
  }
  const redirect = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
  const savedMarket = sessionStorage.getItem(POST_LOGIN_MARKET_KEY);
  const market = savedMarket ?? fallbackMarket;
  if (redirect?.startsWith('/')) return redirect;
  return localizePath('/user', market);
}

/** 读取并清除；仅应在登录成功/失败回调中调用一次 */
export function consumePostLoginUserPath(fallbackMarket: string): string {
  const path = readPostLoginRedirect(fallbackMarket);
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    sessionStorage.removeItem(POST_LOGIN_MARKET_KEY);
  }
  return path;
}
