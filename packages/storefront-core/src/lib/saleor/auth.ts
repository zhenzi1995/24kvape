import { createSaleorClient } from '@/lib/saleor/client';
import { SALEOR_OIDC_PLUGIN_ID } from '@/lib/saleor/constants';

const ME_QUERY = `query { me { id email } }`;

const OBTAIN_TOKENS_MUTATION = `
  mutation ExternalObtainAccessTokens($pluginId: String!, $input: JSONString!) {
    externalObtainAccessTokens(pluginId: $pluginId, input: $input) {
      token
      refreshToken
      csrfToken
      errors { field message code }
    }
  }
`;

export interface SaleorTokens {
  token: string;
  refreshToken?: string | null;
  csrfToken?: string | null;
}

/** SSO：优先换取 Saleor JWT，避免 Logto token 可读 me 但无变更权限 */
export async function resolveSaleorToken(
  logtoAccessToken: string,
  logtoIdToken?: string,
): Promise<SaleorTokens | null> {
  const exchanged = await obtainSaleorTokens(logtoAccessToken, logtoIdToken);
  if (exchanged?.token) {
    return exchanged;
  }

  try {
    const me = await createSaleorClient(logtoAccessToken).request<{
      me: { id: string } | null;
    }>(ME_QUERY);
    if (me.me?.id) {
      return { token: logtoAccessToken };
    }
  } catch {
    // fall through
  }

  return null;
}

export async function obtainSaleorTokens(
  logtoAccessToken: string,
  logtoIdToken?: string,
): Promise<SaleorTokens | null> {
  const input: Record<string, string> = { token: logtoAccessToken };
  if (logtoIdToken) {
    input.id_token = logtoIdToken;
  }

  try {
    const client = createSaleorClient();
    const data = await client.request<{
      externalObtainAccessTokens: {
        token?: string | null;
        refreshToken?: string | null;
        csrfToken?: string | null;
        errors: Array<{ field?: string | null; message?: string | null; code: string }>;
      };
    }>(OBTAIN_TOKENS_MUTATION, {
      pluginId: SALEOR_OIDC_PLUGIN_ID,
      input: JSON.stringify(input),
    });

    const result = data.externalObtainAccessTokens;
    if (result.errors?.length || !result.token) {
      return null;
    }

    return {
      token: result.token,
      refreshToken: result.refreshToken,
      csrfToken: result.csrfToken,
    };
  } catch {
    return null;
  }
}
