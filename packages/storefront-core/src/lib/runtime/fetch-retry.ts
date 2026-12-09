import { createTimeoutFetch } from '@/lib/runtime/fetch-timeout';

type FetchFn = typeof fetch;

/** 网络抖动时自动重试（Saleor / 远程图片等），单次请求带超时 */
export function createRetryFetch(
  retries = 1,
  delayMs = 300,
  timeoutMs = 12_000,
): FetchFn {
  const timedFetch = createTimeoutFetch(timeoutMs);

  return async (input, init) => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await timedFetch(input, init);
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) =>
            setTimeout(resolve, delayMs * (attempt + 1)),
          );
        }
      }
    }
    throw lastError;
  };
}
