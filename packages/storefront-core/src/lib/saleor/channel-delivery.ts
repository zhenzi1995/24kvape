import { unstable_cache } from 'next/cache';
import { fetchStockReadonly } from '@/lib/stock-public';

export type ChannelDeliveryEstimate = {
  minDays: number;
  maxDays: number;
  /** saleor=Stock 从后台运费读出；fallback=渠道默认 */
  source: 'saleor' | 'fallback';
};

/** Stock 不可用时的渠道默认 */
const FALLBACK_BY_CHANNEL: Record<string, { minDays: number; maxDays: number }> = {
  'jp-market': { minDays: 3, maxDays: 5 },
  'eu-market': { minDays: 3, maxDays: 7 },
  'uk-market': { minDays: 3, maxDays: 7 },
  'us-market': { minDays: 5, maxDays: 10 },
  'hub-market': { minDays: 7, maxDays: 12 },
};

function fallbackFor(channel: string): ChannelDeliveryEstimate {
  const hit = FALLBACK_BY_CHANNEL[channel] ?? { minDays: 7, maxDays: 15 };
  return { ...hit, source: 'fallback' };
}

/** 经 Stock App 接口拉取渠道最快运费时效（与库存模块分开） */
async function fetchFromStockApp(
  channel: string,
): Promise<ChannelDeliveryEstimate | null> {
  try {
    const res = await fetchStockReadonly(
      'delivery-estimate',
      { channel },
      { next: { revalidate: 300 } },
    );
    if (!res?.ok) return null;

    const json = (await res.json()) as {
      estimate?: {
        minDays?: number;
        maxDays?: number;
        source?: 'saleor' | 'fallback';
      };
    };
    const est = json.estimate;
    if (
      !est ||
      typeof est.minDays !== 'number' ||
      typeof est.maxDays !== 'number' ||
      est.minDays <= 0 ||
      est.maxDays <= 0
    ) {
      return null;
    }
    return {
      minDays: Math.round(est.minDays),
      maxDays: Math.round(est.maxDays),
      source: est.source === 'saleor' ? 'saleor' : 'fallback',
    };
  } catch {
    return null;
  }
}

async function resolveChannelDeliveryEstimate(
  channel: string,
): Promise<ChannelDeliveryEstimate> {
  const fromStock = await fetchFromStockApp(channel);
  return fromStock ?? fallbackFor(channel);
}

/** 按渠道缓存运费时效（5 分钟） */
export async function fetchChannelDeliveryEstimateCached(
  channel: string,
): Promise<ChannelDeliveryEstimate> {
  const ch = channel.trim() || 'hub-market';
  return unstable_cache(
    () => resolveChannelDeliveryEstimate(ch),
    ['channel-delivery-estimate-v2', ch],
    {
      revalidate: 300,
      tags: [`channel-delivery-${ch}`],
    },
  )();
}
