import { getLogtoPostLogoutUri } from '@/lib/config';
import { localizePath } from '@/lib/market/market-path';

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

/**
 * 退出登录：生产走 Logto end session；本地若 post_logout URI 未在 Logto 登记则清 token 后回首页。
 */
export async function storefrontSignOut(
  signOut: (postLogoutRedirectUri?: string) => Promise<void>,
  clearAllTokens: () => Promise<void>,
  market: string,
): Promise<void> {
  const postLogoutUri = getLogtoPostLogoutUri(market);

  if (isLocalDevHost() && postLogoutUri.includes('localhost')) {
    await clearAllTokens();
    window.location.assign(localizePath('/', market));
    return;
  }

  await signOut(postLogoutUri);
}
