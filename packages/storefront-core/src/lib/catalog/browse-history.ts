import { brandKey } from '@/config/brand';
export interface BrowseHistoryItem {
  slug: string;
  name: string;
  imageUrl: string | null;
  viewedAt: number;
  priceAmount?: number | null;
  currency?: string | null;
  reviewCount?: number;
  reviewStars?: number;
}

const STORAGE_KEY = brandKey('browse_history', '_');
const MAX_ITEMS = 10;

export function readBrowseHistory(): BrowseHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BrowseHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordBrowseHistory(item: Omit<BrowseHistoryItem, 'viewedAt'>): void {
  if (typeof window === 'undefined') return;
  const next: BrowseHistoryItem = { ...item, viewedAt: Date.now() };
  const list = readBrowseHistory().filter((row) => row.slug !== item.slug);
  list.unshift(next);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
}
