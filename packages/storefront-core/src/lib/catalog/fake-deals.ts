import type { FakeDealCampaign } from '@/lib/storefront-ops';
import { calcFlashSaleOriginPrice } from '@/lib/pdp/pricing';
import { hashSeed } from '@/lib/runtime/hash';

export type DealMatchProduct = {
  id?: string | null;
  slug?: string | null;
  category?: { slug?: string | null } | null;
};

export function fakeDealCycleMs(deal: FakeDealCampaign): number {
  if (deal.cycle === 'hours') {
    const hours = Math.min(24, Math.max(1, Math.round(deal.hours || 12)));
    return hours * 60 * 60 * 1000;
  }
  if (deal.cycle === '7d') return 7 * 24 * 60 * 60 * 1000;
  return 3 * 24 * 60 * 60 * 1000;
}

function windowMs(deal: FakeDealCampaign): { start: number; end: number } | null {
  const start = Number(deal.startsAt);
  const end = Number(deal.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

export function isFakeDealLive(deal: FakeDealCampaign, now = Date.now()): boolean {
  if (!deal.enabled) return false;
  const win = windowMs(deal);
  if (!win) return true;
  if (now < win.start) return false;
  if (deal.repeat === false && now > win.end) return false;
  return true;
}

/** 当前轮次总时长（毫秒） */
export function getFakeDealDurationMs(deal: FakeDealCampaign): number {
  const win = windowMs(deal);
  if (win) return Math.max(1, win.end - win.start);
  return Math.max(1, fakeDealCycleMs(deal));
}

/** 有开始/结束则按窗口（可循环）；否则旧数据走周期取模 */
export function getFakeDealRemainingMs(
  deal: FakeDealCampaign,
  now = Date.now(),
): number {
  const win = windowMs(deal);
  if (win) {
    if (now < win.start) return 0;
    const duration = win.end - win.start;
    if (deal.repeat === false) {
      return Math.max(0, win.end - now);
    }
    return duration - ((now - win.start) % duration);
  }
  const cycleMs = fakeDealCycleMs(deal);
  if (cycleMs <= 0) return 0;
  const offset = hashSeed(deal.id) % cycleMs;
  return cycleMs - ((now + offset) % cycleMs);
}

/**
 * 秒杀进度 0–100：随时间推进「抢光」感。
 * 每商品略有起点差异，避免整排齐刷刷同一格。
 */
export function getFakeDealProgressPercent(
  deal: FakeDealCampaign,
  productKey = '',
  now = Date.now(),
): number {
  const duration = getFakeDealDurationMs(deal);
  const remaining = getFakeDealRemainingMs(deal, now);
  const elapsed = Math.min(1, Math.max(0, 1 - remaining / duration));
  const seed = hashSeed(`${deal.id}:${productKey}`) % 18;
  const floor = 28 + seed;
  const pct = floor + elapsed * (92 - floor);
  return Math.min(96, Math.max(floor, Math.round(pct)));
}

function isAllChannelSlug(dealChannel: string) {
  return !dealChannel || dealChannel === '*' || dealChannel === '__all__';
}

function dealAppliesToChannel(deal: FakeDealCampaign, channelSlug: string) {
  const dealChannel = (deal.channelSlug || '').trim();
  return isAllChannelSlug(dealChannel) || dealChannel === channelSlug;
}

/** 当前渠道正在进行的假折扣活动（指定渠道优先于「全部渠道」） */
export function listLiveDealsForChannel(
  campaigns: FakeDealCampaign[] | undefined,
  channelSlug: string,
  now = Date.now(),
): FakeDealCampaign[] {
  if (!campaigns?.length || !channelSlug) return [];
  const exact: FakeDealCampaign[] = [];
  const all: FakeDealCampaign[] = [];
  for (const deal of campaigns) {
    if (!isFakeDealLive(deal, now)) continue;
    const dealChannel = (deal.channelSlug || '').trim();
    if (isAllChannelSlug(dealChannel)) all.push(deal);
    else if (dealChannel === channelSlug) exact.push(deal);
  }
  return exact.length ? exact : all;
}

export function matchFakeDeal(
  campaigns: FakeDealCampaign[] | undefined,
  channelSlug: string,
  product: DealMatchProduct,
  now = Date.now(),
): FakeDealCampaign | null {
  if (!campaigns?.length || !channelSlug) return null;
  const id = product.id?.trim() || '';
  const slug = product.slug?.trim() || '';
  const categorySlug = product.category?.slug?.trim() || '';

  const matchesProduct = (deal: FakeDealCampaign) => {
    if (!isFakeDealLive(deal, now)) return false;
    if (deal.allProducts) return true;
    const productHit = (deal.products ?? []).some(
      (p) => (id && p.id === id) || (slug && p.slug === slug),
    );
    if (productHit) return true;
    return (
      Boolean(categorySlug) &&
      (deal.categories ?? []).some((c) => c.slug === categorySlug || c.id === categorySlug)
    );
  };

  // 先匹配指定渠道，再匹配「全部渠道」
  for (const deal of campaigns) {
    const dealChannel = (deal.channelSlug || '').trim();
    if (isAllChannelSlug(dealChannel) || dealChannel !== channelSlug) continue;
    if (matchesProduct(deal)) return deal;
  }
  for (const deal of campaigns) {
    if (!dealAppliesToChannel(deal, channelSlug)) continue;
    const dealChannel = (deal.channelSlug || '').trim();
    if (!isAllChannelSlug(dealChannel)) continue;
    if (matchesProduct(deal)) return deal;
  }
  return null;
}

export function resolveDealDiscountPercent(
  campaigns: FakeDealCampaign[] | undefined,
  channelSlug: string,
  product: DealMatchProduct,
): { percent: number; deal: FakeDealCampaign | null } {
  const deal = matchFakeDeal(campaigns, channelSlug, product);
  if (deal) return { percent: deal.discountPercent, deal };
  return { percent: 0, deal: null };
}

export function resolveDealCompareAt(
  amount: number,
  currency: string,
  percent: number,
): { amount: number; currency: string } | null {
  if (amount <= 0 || percent <= 0) return null;
  const origin = calcFlashSaleOriginPrice(amount, percent);
  if (origin <= amount) return null;
  return { amount: origin, currency };
}

type MoneyLike = { amount: number; currency: string };

/**
 * 划线价优先级：Saleor priorPrice（价格表划线）> 运营假折扣百分比。
 * 返回展示用原价与折扣百分比（用于角标）。
 */
export function resolveDisplayCompareAt(
  price: MoneyLike | null | undefined,
  prior: MoneyLike | null | undefined,
  dealPercent: number,
): { compare: MoneyLike | null; percent: number } {
  if (!price || price.amount <= 0) return { compare: null, percent: 0 };
  if (prior && prior.amount > price.amount) {
    const percent = Math.max(
      1,
      Math.round((1 - price.amount / prior.amount) * 100),
    );
    return { compare: prior, percent };
  }
  const fromDeal = resolveDealCompareAt(
    price.amount,
    price.currency,
    dealPercent,
  );
  return {
    compare: fromDeal,
    percent: fromDeal ? dealPercent : 0,
  };
}

