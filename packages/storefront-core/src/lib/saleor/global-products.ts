import {
  STORE_CHANNELS,
  type ChannelSlug,
} from '@/config/store.config';
import { fetchProductBySlug, searchProducts } from '@/lib/saleor/queries';
import type { Product, ProductListItem } from '@/lib/saleor/types';

/** @deprecated 全球站已改为只读 hub-market，不再跨渠道聚合 */
export const AGGREGATE_CHANNEL_SLUGS = Object.keys(STORE_CHANNELS) as ChannelSlug[];

/** 全球站是否跨渠道聚合商品（已关闭：只展示 hub-market 的 USD 货架） */
export function isGlobalAggregateChannel(_channel: string): boolean {
  return false;
}

function stockScore(product: ProductListItem): number {
  return (product.variants ?? []).reduce(
    (sum, v) => sum + Math.max(0, v.quantityAvailable ?? 0),
    0,
  );
}

/** 同 slug 优先保留库存更高的渠道版本；库存相同时按渠道配置顺序 */
export function mergeProductsBySlug(
  lists: Array<{ channel: string; products: ProductListItem[] }>,
): ProductListItem[] {
  const map = new Map<string, { product: ProductListItem; channel: string }>();
  const priority = new Map(
    AGGREGATE_CHANNEL_SLUGS.map((slug, index) => [slug, index]),
  );

  for (const { channel, products } of lists) {
    for (const product of products) {
      const prev = map.get(product.slug);
      if (!prev) {
        map.set(product.slug, { product, channel });
        continue;
      }
      const prevScore = stockScore(prev.product);
      const nextScore = stockScore(product);
      if (nextScore > prevScore) {
        map.set(product.slug, { product, channel });
        continue;
      }
      if (nextScore < prevScore) continue;
      const prevRank = priority.get(prev.channel as ChannelSlug) ?? 99;
      const nextRank = priority.get(channel as ChannelSlug) ?? 99;
      if (nextRank < prevRank) {
        map.set(product.slug, { product, channel });
      }
    }
  }

  return [...map.values()].map((row) => row.product);
}

/** 拉取各渠道全量商品后按 slug 去重合并（不走 global 递归） */
export async function mergeAllChannelProducts(
  fetchChannelAll: (channel: string) => Promise<ProductListItem[]>,
): Promise<ProductListItem[]> {
  const lists = await Promise.all(
    AGGREGATE_CHANNEL_SLUGS.map(async (channel) => ({
      channel,
      products: await fetchChannelAll(channel),
    })),
  );
  return mergeProductsBySlug(lists);
}

/** 全球站首页/列表：合并全渠道后做 offset 分页（after 为数字字符串） */
export async function fetchAggregatedProductsPage(
  first: number,
  after: string | undefined,
  fetchChannelAll: (channel: string) => Promise<ProductListItem[]>,
): Promise<{ products: ProductListItem[]; hasNextPage: boolean; endCursor?: string }> {
  const all = await mergeAllChannelProducts(fetchChannelAll);
  const start = after && /^\d+$/.test(after) ? Number.parseInt(after, 10) : 0;
  const safeStart = Number.isFinite(start) && start > 0 ? start : 0;
  const slice = all.slice(safeStart, safeStart + first);
  const next = safeStart + slice.length;
  return {
    products: slice,
    hasNextPage: next < all.length,
    endCursor: next < all.length ? String(next) : undefined,
  };
}

/** 全球站：当前渠道无货时再扫其它渠道 */
export async function fetchProductBySlugAcrossChannels(
  slug: string,
  channel: string,
  languageCode: string = 'en',
): Promise<{ product: Product | null; resolvedChannel: string }> {
  const primary = await fetchProductBySlug(slug, channel, languageCode);
  if (primary) return { product: primary, resolvedChannel: channel };

  if (!isGlobalAggregateChannel(channel)) {
    return { product: null, resolvedChannel: channel };
  }

  for (const ch of AGGREGATE_CHANNEL_SLUGS) {
    if (ch === channel) continue;
    const product = await fetchProductBySlug(slug, ch, languageCode);
    if (product) return { product, resolvedChannel: ch };
  }

  return { product: null, resolvedChannel: channel };
}

/** 全球站搜索：合并各渠道结果并按 slug 去重 */
export async function searchProductsAcrossChannels(
  query: string,
  first: number,
): Promise<ProductListItem[]> {
  const lists = await Promise.all(
    AGGREGATE_CHANNEL_SLUGS.map(async (channel) => ({
      channel,
      products: await searchProducts(query, first, channel),
    })),
  );
  return mergeProductsBySlug(lists).slice(0, first);
}

/** 结账：行必须属于当前 URL 渠道；混渠道或错渠道一律 conflict */
export function resolveCheckoutChannel(
  requestChannel: string,
  lines: Array<{ sourceChannel?: string | null }>,
): { channel: string; conflict: boolean } {
  const sources = [
    ...new Set(
      lines
        .map((line) => line.sourceChannel?.trim())
        .filter((ch): ch is string => Boolean(ch)),
    ),
  ];
  if (sources.length === 0) return { channel: requestChannel, conflict: false };
  if (sources.length > 1) return { channel: requestChannel, conflict: true };
  // 单渠道但与当前站不一致（例如国际站加购后打开 /pl）→ 拒绝
  if (sources[0] !== requestChannel) {
    return { channel: requestChannel, conflict: true };
  }
  return { channel: sources[0]!, conflict: false };
}
