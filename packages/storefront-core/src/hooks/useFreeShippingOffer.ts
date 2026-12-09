'use client';

import { useEffect, useState } from 'react';
import { api, type FreeShippingOffer } from '@/sdk';

/** 渠道 → 免运门槛；站内跳转（首页→详情→购物车）复用，免重复请求与进度条晚出现 */
const offerCache = new Map<string, FreeShippingOffer>();
const inflight = new Map<string, Promise<FreeShippingOffer | null>>();

function loadOffer(channelSlug: string): Promise<FreeShippingOffer | null> {
  const pending = inflight.get(channelSlug);
  if (pending) return pending;

  const task = api.shop
    .freeShipping({ channel: channelSlug })
    .then((offer) => {
      if (offer) offerCache.set(channelSlug, offer);
      return offer;
    })
    .catch(() => null)
    .finally(() => inflight.delete(channelSlug));
  inflight.set(channelSlug, task);
  return task;
}

export function useFreeShippingOffer(channelSlug: string): FreeShippingOffer | null {
  // 仅在挂载后读缓存，保证服务端与客户端首帧一致（均为 null）
  const [offer, setOffer] = useState<FreeShippingOffer | null>(null);

  useEffect(() => {
    if (!channelSlug) return;
    const cached = offerCache.get(channelSlug);
    if (cached) {
      setOffer(cached);
      return;
    }
    let cancelled = false;
    void loadOffer(channelSlug).then((next) => {
      if (!cancelled && next) setOffer(next);
    });
    return () => {
      cancelled = true;
    };
  }, [channelSlug]);

  return offer;
}

/** 免运进度：按购物车合计与门槛计算还差多少、百分比 */
export function getFreeShippingProgress(
  subtotal: number,
  offer: FreeShippingOffer | null,
): { left: number; progress: number } {
  if (!offer || offer.amount <= 0) return { left: 0, progress: 0 };
  return {
    left: Math.max(0, offer.amount - subtotal),
    progress: Math.min(100, Math.round((subtotal / offer.amount) * 100)),
  };
}
