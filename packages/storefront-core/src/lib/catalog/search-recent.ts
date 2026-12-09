/** 本地搜索历史（顶栏 / 搜索页共用） */

export const SEARCH_RECENT_KEY = '24kvape_search_recent_v2';
const SEARCH_RECENT_KEY_LEGACY = '24kvape_search_recent';
export const SEARCH_RECENT_MAX = 8;

export type SearchRecentItem = {
  keyword: string;
  imageUrl?: string;
};

export function readSearchRecent(): SearchRecentItem[] {
  try {
    const raw = localStorage.getItem(SEARCH_RECENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((row) => {
          if (typeof row === 'string') {
            const keyword = row.trim();
            return keyword ? { keyword } : null;
          }
          if (!row || typeof row !== 'object') return null;
          const obj = row as Record<string, unknown>;
          const keyword = String(obj.keyword ?? '').trim();
          if (!keyword) return null;
          const imageUrl = String(obj.imageUrl ?? '').trim();
          return {
            keyword,
            ...(imageUrl ? { imageUrl } : {}),
          } satisfies SearchRecentItem;
        })
        .filter(Boolean)
        .slice(0, SEARCH_RECENT_MAX) as SearchRecentItem[];
    }

    const legacy = localStorage.getItem(SEARCH_RECENT_KEY_LEGACY);
    if (!legacy) return [];
    const parsed = JSON.parse(legacy) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((x) => String(x).trim())
      .filter(Boolean)
      .slice(0, SEARCH_RECENT_MAX)
      .map((keyword) => ({ keyword }));
  } catch {
    return [];
  }
}

export function writeSearchRecent(items: SearchRecentItem[]) {
  try {
    localStorage.setItem(
      SEARCH_RECENT_KEY,
      JSON.stringify(items.slice(0, SEARCH_RECENT_MAX)),
    );
  } catch {
    /* ignore */
  }
}

export function pushSearchRecent(q: string, imageUrl?: string) {
  const term = q.trim();
  if (!term) return;
  const next: SearchRecentItem[] = [
    {
      keyword: term,
      ...(imageUrl?.trim() ? { imageUrl: imageUrl.trim() } : {}),
    },
    ...readSearchRecent().filter(
      (x) => x.keyword.toLowerCase() !== term.toLowerCase(),
    ),
  ];
  writeSearchRecent(next);
}

export function clearSearchRecent() {
  writeSearchRecent([]);
}
