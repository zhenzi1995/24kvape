import { getLogtoRedirectUri, LOGTO_APP_ID, LOGTO_ENDPOINT } from '@/lib/config';
import { getStorefrontLogtoClientOrNull } from '@/lib/auth/logto-client';
import { buildLogtoSignInPageUrl } from '@/lib/auth/logto-oidc';
import { logtoSignInExtraParams } from '@/lib/auth/logto-ui-locales';
import type { LanguageCode } from '@/config/store.config';

/**
 * 发起登录：直跳 auth.lynkhex.com（无本站反代）。
 * 优先走 OIDC authorize（回调可换 token）；失败则退到老板指定的 /sign-in?app_id=…
 */
export async function startStorefrontLogtoSignIn(
  languageCode: LanguageCode,
): Promise<void> {
  const extraParams = logtoSignInExtraParams(languageCode);
  const client = getStorefrontLogtoClientOrNull();

  if (client) {
    try {
      await client.signIn({
        redirectUri: getLogtoRedirectUri(),
        extraParams,
      });
      return;
    } catch {
      // fall through
    }
  }

  window.location.assign(
    buildLogtoSignInPageUrl(LOGTO_ENDPOINT, LOGTO_APP_ID, extraParams),
  );
}
