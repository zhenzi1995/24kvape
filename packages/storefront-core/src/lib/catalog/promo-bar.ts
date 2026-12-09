import type { PromoBarSettings } from '@/lib/storefront-ops';
import { hashSeed } from '@/lib/runtime/hash';

const DAY_MS = 24 * 60 * 60 * 1000;

function clampDays(n: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(14, Math.max(1, Math.round(n)));
}

/** 按商品稳定落在 [minDays, maxDays] 的周期毫秒，过期后自动进入下一轮。 */
export function getPromoBarCycleMs(
  promo: PromoBarSettings,
  productKey: string,
): number {
  const minDays = clampDays(promo.minDays, 1);
  let maxDays = clampDays(promo.maxDays, 3);
  if (maxDays < minDays) maxDays = minDays;
  const span = maxDays - minDays;
  const days =
    span === 0 ? minDays : minDays + (hashSeed(`promo-cycle:${productKey}`) % (span + 1));
  return days * DAY_MS;
}

/** 当前轮次剩余毫秒；同商品刷新后倒计时连续，不会整站齐刷。 */
export function getPromoBarRemainingMs(
  promo: PromoBarSettings,
  productKey: string,
  now = Date.now(),
): number {
  const cycleMs = getPromoBarCycleMs(promo, productKey);
  if (cycleMs <= 0) return 0;
  const offset = hashSeed(`promo-offset:${productKey}`) % cycleMs;
  return cycleMs - ((now + offset) % cycleMs);
}
