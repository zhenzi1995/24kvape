import BaseClient from '@logto/client';
import {
  isLogtoRequestErrorJson,
  LogtoError,
  LogtoRequestError,
} from '@logto/js';
import {
  BrowserStorage,
  generateCodeChallenge,
  generateCodeVerifier,
  generateState,
} from '@logto/browser';
import type { LogtoConfig } from '@logto/react';
import { buildLogtoOidcConfig } from '@/lib/auth/logto-oidc';

let storefrontLogtoClient: StorefrontLogtoClient | null = null;

/** LogtoProvider 创建 client 后可通过此函数拿到原始实例（避免 useLogto proxy 吞错） */
export function getStorefrontLogtoClient(): StorefrontLogtoClient {
  if (!storefrontLogtoClient) {
    throw new Error('StorefrontLogtoClient not initialized');
  }
  return storefrontLogtoClient;
}

/** 渲染期可能尚未创建，调用方需判空，避免整页崩掉 */
export function getStorefrontLogtoClientOrNull(): StorefrontLogtoClient | null {
  return storefrontLogtoClient;
}

function json502(): Response {
  return new Response(JSON.stringify({ error: 'logto_unreachable' }), {
    status: 502,
    headers: { 'content-type': 'application/json' },
  });
}

/** 直连 Logto；不经本站 /api/login 反代 */
const directFetch: typeof fetch = async (input, init) => {
  try {
    return await fetch(input, init);
  } catch {
    return json502();
  }
};

/**
 * 自建 requester：4xx 认证失败不 console.error，避免 Next 开发态错误浮层打断详情页。
 */
function createQuietRequester(fetchFunction: typeof fetch) {
  return async (...args: Parameters<typeof fetch>) => {
    const response = await fetchFunction(...args);
    if (!response.ok) {
      const cloned = response.clone();
      const responseJson = await response.json().catch(() => ({}));
      if (response.status >= 500) {
        console.error(`Logto requester error: [status=${response.status}]`, responseJson);
      }
      if (!isLogtoRequestErrorJson(responseJson)) {
        throw new LogtoError('unexpected_response_error', responseJson);
      }
      const { code, message } = responseJson;
      throw new LogtoRequestError(code, message, cloned);
    }
    return response.json();
  };
}

export class StorefrontLogtoClient extends BaseClient {
  constructor(config: LogtoConfig) {
    super(config, {
      requester: createQuietRequester(directFetch),
      navigate: (url) => {
        window.location.assign(url);
      },
      storage: new BrowserStorage(config.appId),
      generateCodeChallenge,
      generateCodeVerifier,
      generateState,
    });
    // 跳过 .well-known（会打到 /api/login 或被 WAF/CORS 拦）；用 Logto 固定路径
    const oidc = buildLogtoOidcConfig(config.endpoint);
    Object.defineProperty(this, 'getOidcConfig', {
      value: async () => oidc,
      writable: false,
      configurable: true,
    });
    storefrontLogtoClient = this;
  }
}
