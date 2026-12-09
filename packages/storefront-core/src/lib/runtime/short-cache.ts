/** 进程内短 TTL 缓存（减轻评论/Saleor 重复读；多实例各自缓存） */

type Entry = { value: unknown; expiresAt: number };

const store = new Map<string, Entry>();
const MAX_ENTRIES = 300;

if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now > entry.expiresAt) store.delete(key);
    }
  }, 60_000).unref?.();
}

function trimIfNeeded() {
  if (store.size <= MAX_ENTRIES) return;
  const oldest = [...store.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
  for (let i = 0; i < oldest.length - MAX_ENTRIES; i++) {
    store.delete(oldest[i]![0]);
  }
}

export async function withShortCache<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now < hit.expiresAt) {
    return hit.value as T;
  }
  const value = await loader();
  store.set(key, { value, expiresAt: now + ttlMs });
  trimIfNeeded();
  return value;
}

export function cacheKeyParts(...parts: (string | number | undefined)[]): string {
  return parts.filter((p) => p != null && p !== '').join(':');
}

/** 点赞/发评后清除评论列表进程内缓存 */
export function invalidateShortCacheByPrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
