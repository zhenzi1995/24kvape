'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import {
  getFakeDealRemainingMs,
  matchFakeDeal,
} from '@/lib/catalog/fake-deals';
import { getPromoBarRemainingMs } from '@/lib/catalog/promo-bar';

const EMPTY = {
  days: 0,
  h: '--',
  m: '--',
  s: '--',
  t: '--',
  enabled: false,
  label: '',
};

function formatRemaining(remainingMs: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const totalHours = Math.floor(remainingMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = days > 0 ? totalHours % 24 : totalHours;

  return {
    days,
    h: pad(hours),
    m: pad(Math.floor((remainingMs % 3_600_000) / 60_000)),
    s: pad(Math.floor((remainingMs % 60_000) / 1000)),
    t: pad(Math.floor((remainingMs % 1000) / 10)),
  };
}

function dealHasFixedWindow(deal: { startsAt?: number; endsAt?: number }) {
  const start = Number(deal.startsAt);
  const end = Number(deal.endsAt);
  return Number.isFinite(start) && Number.isFinite(end) && end > start;
}

/**
 * 详情页秒杀倒计时（读运营配置，改完不必重打包）：
 * - ops.promo.enabled 总开关
 * - 仅命中假折扣活动的商品显示
 * - 有活动起止时间用活动剩余；否则按 promo.minDays～maxDays 按商品稳定续期
 * - 文案：活动文案 → promo.label → 前台 i18n 默认
 */
export function useSaleCountdown(product: {
  id?: string | null;
  slug: string;
  category?: { slug?: string | null } | null;
}) {
  const ops = useStorefrontOps();
  const { channelSlug } = useLocale();
  const promo = ops.promo;
  const promoEnabled = Boolean(promo?.enabled);
  const minDays = promo?.minDays ?? 1;
  const maxDays = promo?.maxDays ?? 3;

  const deal = useMemo(
    () => matchFakeDeal(ops.deals, channelSlug, product),
    [ops.deals, channelSlug, product],
  );

  const productKey = product.id?.trim() || product.slug || 'product';
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (!promoEnabled || !deal) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      if (dealHasFixedWindow(deal)) {
        setRemainingMs(getFakeDealRemainingMs(deal));
        return;
      }
      setRemainingMs(
        getPromoBarRemainingMs(
          { enabled: true, label: '', minDays, maxDays },
          `${deal.id}:${productKey}`,
        ),
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [promoEnabled, minDays, maxDays, deal, productKey]);

  if (!promoEnabled || !deal) return EMPTY;

  const label = (deal.label?.trim() || promo.label?.trim() || '').trim();

  return {
    ...formatRemaining(remainingMs),
    enabled: true,
    label,
  };
}
