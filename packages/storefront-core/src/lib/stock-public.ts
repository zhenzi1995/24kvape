import { STOCK_APP_URL } from '@/lib/config';

type FetchInit = Omit<RequestInit, 'headers'> & {
  next?: { revalidate?: number | false; tags?: string[] };
};

/** 网关偶发的瞬时错误：值得重试一次 */
const TRANSIENT_STATUS = new Set([502, 503, 504]);
const RETRY_DELAY_MS = 400;
/** 浏览器端：同一请求在这个时间内复用结果，避免多个组件同时打同一接口 */
const BROWSER_TTL_MS = 5_000;

const inflight = new Map<string, Promise<Response | null>>();
const recent = new Map<string, { at: number; res: Response }>();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, init);
      if (!TRANSIENT_STATUS.has(res.status) || attempt === 1) return res;
    } catch {
      if (attempt === 1) return null;
    }
    await sleep(RETRY_DELAY_MS);
  }
  return null;
}

function internalKey(): string | undefined {
  return process.env.LYNK_STOCK_INTERNAL_KEY?.trim() || undefined;
}

/**
 * 解析 Stock 上游 URL：
 * - 浏览器：优先同域 BFF `/api/sf/stock/*`（密钥只在 Node 上）
 * - 服务端有密钥：打插件公开路由 `/api/public/*` + x-lynk-stock-key（插件按租户校验密钥）
 * - 否则回退公开 `/api/public/*`（静态站兼容）
 */
function resolveStockUpstream(
  path: string,
  isBrowser: boolean,
): { url: string; headers: Record<string, string> } | null {
  const clean = path.replace(/^\//, '');

  if (isBrowser) {
    return {
      url: `/api/sf/stock/${clean}`,
      headers: { Accept: 'application/json' },
    };
  }

  if (!STOCK_APP_URL) return null;

  const key = internalKey();
  if (key) {
    return {
      url: `${STOCK_APP_URL}/api/public/${clean}`,
      headers: {
        Accept: 'application/json',
        'x-lynk-stock-key': key,
      },
    };
  }

  return {
    url: `${STOCK_APP_URL}/api/public/${clean}`,
    headers: { Accept: 'application/json' },
  };
}

/**
 * 调 Stock 插件的统一入口（GET / POST 共用）：
 * - 浏览器只打同域 BFF，不直接碰插件
 * - Node SSR / Route Handler 用内部密钥打插件 `/api/public/*`
 * - 静态站：BFF 404 时回退 NEXT_PUBLIC 公开接口
 */
export async function stockRequest(path: string, init: FetchInit = {}): Promise<Response | null> {
  const isBrowser = typeof window !== 'undefined';
  const upstream = resolveStockUpstream(path, isBrowser);
  if (!upstream) return null;

  const key = `${init.method ?? 'GET'} ${upstream.url} ${typeof init.body === 'string' ? init.body : ''}`;

  if (isBrowser) {
    const hit = recent.get(key);
    if (hit && Date.now() - hit.at < BROWSER_TTL_MS) return hit.res.clone();
  }

  let pending = inflight.get(key);
  if (!pending) {
    pending = (async () => {
      const headers: Record<string, string> = {
        ...upstream.headers,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      };
      let res = await fetchWithRetry(upstream.url, { ...init, headers });

      // 静态导出没有 BFF：回退公开 /api/public（需 NEXT_PUBLIC_STOCK_APP_URL）
      if (
        isBrowser &&
        STOCK_APP_URL &&
        (!res || res.status === 404 || res.status === 405)
      ) {
        const clean = path.replace(/^\//, '');
        res = await fetchWithRetry(`${STOCK_APP_URL}/api/public/${clean}`, {
          ...init,
          headers: {
            Accept: 'application/json',
            ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          },
        });
      }

      if (isBrowser && res?.ok) recent.set(key, { at: Date.now(), res: res.clone() });
      return res;
    })().finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }

  const res = await pending;
  return res ? res.clone() : null;
}

/**
 * 调 Stock 只读接口 `<name>`（经 BFF 或内部密钥，不再要求浏览器直连）。
 */
export function fetchStockReadonly(
  name: string,
  query: Record<string, string>,
  init: FetchInit = {},
): Promise<Response | null> {
  const search = new URLSearchParams(query).toString();
  return stockRequest(`${name}${search ? `?${search}` : ''}`, init);
}
