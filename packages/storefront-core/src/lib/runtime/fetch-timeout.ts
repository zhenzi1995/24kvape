type FetchFn = typeof fetch;

function mergeSignals(signals: AbortSignal[]): AbortSignal {
  if (signals.length === 0) return new AbortController().signal;
  if (signals.length === 1) return signals[0]!;
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort();
      return controller.signal;
    }
    signal.addEventListener('abort', onAbort, { once: true });
  }
  return controller.signal;
}

/** 单次 fetch，超时后 abort，避免页面长时间白屏 */
export function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const signal = init?.signal
    ? mergeSignals([init.signal, controller.signal])
    : controller.signal;

  return fetch(input, { ...init, signal }).finally(() => {
    clearTimeout(timeoutId);
  });
}

export function createTimeoutFetch(timeoutMs: number): FetchFn {
  return (input, init) => fetchWithTimeout(input, init, timeoutMs);
}
