import { unstable_cache } from 'next/cache';
import { DEFAULT_CHANNEL_SLUG, STORE_CHANNELS } from '@/config/store.config';
import { fetchAllProducts } from '@/lib/saleor/queries';
import {
  isGlobalAggregateChannel,
  mergeAllChannelProducts,
} from '@/lib/saleor/global-products';
import type { ProductListItem } from '@/lib/saleor/types';

const REVALIDATE_SECONDS = 120;

/** 单渠道全量商品（不含全球聚合，避免递归） */
export async function fetchSingleChannelAllProductsCached(
  channel: string,
): Promise<ProductListItem[]> {
  const cached = await unstable_cache(
    () => fetchAllProducts(channel),
    ['saleor-all-products-v3', channel],
    {
      revalidate: REVALIDATE_SECONDS,
      tags: [`saleor-all-products-${channel}`],
    },
  )();

  // 空结果可能是瞬时失败被缓存；自动集合依赖全量列表，再直拉一次兜底
  if (cached.length === 0) {
    try {
      return await fetchAllProducts(channel);
    } catch {
      return [];
    }
  }

  return cached;
}

/** 渠道全量商品列表（各渠道独立；全球站仅 hub-market） */
export async function fetchAllProductsCached(
  channel?: string,
): Promise<ProductListItem[]> {
  const ch = channel ?? DEFAULT_CHANNEL_SLUG;
  if (isGlobalAggregateChannel(ch)) {
    return unstable_cache(
      () => mergeAllChannelProducts(fetchSingleChannelAllProductsCached),
      ['saleor-all-products-merged-v2'],
      {
        revalidate: REVALIDATE_SECONDS,
        tags: [
          'saleor-all-products-merged',
          ...Object.keys(STORE_CHANNELS).map((c) => `saleor-all-products-${c}`),
        ],
      },
    )();
  }
  return fetchSingleChannelAllProductsCached(ch);
}
