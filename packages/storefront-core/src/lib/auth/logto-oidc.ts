import type { OidcConfigResponse } from '@logto/js';

/**
 * Logto 标准 OIDC 路径（固定，不请求 .well-known）。
 * 浏览器直连 auth.lynkhex.com，不经本站反代。
 */
export function buildLogtoOidcConfig(endpoint: string): OidcConfigResponse {
  const base = endpoint.replace(/\/$/, '');
  const issuer = `${base}/oidc`;
  return {
    authorizationEndpoint: `${issuer}/auth`,
    tokenEndpoint: `${issuer}/token`,
    userinfoEndpoint: `${issuer}/me`,
    endSessionEndpoint: `${issuer}/session/end`,
    revocationEndpoint: `${issuer}/token/revocation`,
    jwksUri: `${issuer}/jwks`,
    issuer,
  };
}

/** 老板指定的登录入口（体验页）；正式 OAuth 仍走 /oidc/auth → 同页 */
export function buildLogtoSignInPageUrl(
  endpoint: string,
  appId: string,
  extraParams?: Record<string, string>,
): string {
  const url = new URL(`${endpoint.replace(/\/$/, '')}/sign-in`);
  url.searchParams.set('app_id', appId);
  if (extraParams) {
    for (const [key, value] of Object.entries(extraParams)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}
