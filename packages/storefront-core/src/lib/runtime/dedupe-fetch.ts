/** 同 key 并发请求合并，避免 StrictMode 双挂载重复打 API */
const inflight = new Map<string, Promise<unknown>>();

export function dedupeFetch<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;

  const task = fn().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, task);
  return task;
}
