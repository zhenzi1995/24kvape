import { COD_APP_URL, SALEOR_API_URL } from '@/lib/config';
import { fetchPaymentGateways, type PaymentGatewayInfo } from '@/lib/saleor/payment';
import { cacheKeyParts, withShortCache } from '@/lib/runtime/short-cache';
import { resolveScope } from '../scope';
import type { Scope } from '../types';

export type PaymentMethodKind = 'cod' | 'bank';

export interface EligibilityInput {
  amount: number;
  email?: string;
  userId?: string;
  currency?: string;
  warehouseIds?: string[];
  variantIds?: string[];
  lines?: Array<{ variantId: string; lineTotal: number }>;
}

/** COD / 银行转账资格（来自 24kvape 支付应用，字段是两种方式的并集） */
export interface Eligibility {
  visible?: boolean;
  selectable?: boolean;
  allowed: boolean;
  enabled?: boolean;
  reason?: string | null;
  userKind?: 'new' | 'returning';
  discount?: { percentOff: number | null; fixedAmountOff: number | null };
  estimatedDiscount?: number;
  promoCode?: string | null;
  evaluatedAmount?: number;
  amountRange?: { minAmount: number | null; maxAmount: number | null };
  account?: {
    currency: string;
    accountName: string;
    bankName: string;
    accountNumber: string;
    routingOrBic: string | null;
    extraNote: string | null;
  } | null;
  instructions?: string | null;
  /** 没有配置支付应用：前台直接放行（COD）/ 隐藏（银行转账） */
  skipped?: boolean;
  error?: string;
}

const ENDPOINT: Record<PaymentMethodKind, string> = {
  cod: '/api/public/cod-eligibility',
  bank: '/api/public/bank-eligibility',
};

/** 没接支付应用时的默认：COD 放行，银行转账不显示 */
const SKIPPED: Record<PaymentMethodKind, Eligibility> = {
  cod: { visible: true, selectable: true, allowed: true, enabled: true, reason: null, skipped: true },
  bank: { visible: false, selectable: false, allowed: false, enabled: false, reason: null, skipped: true },
};

export const payment = {
  /** 当前渠道 + 币种可用的支付网关 */
  async gateways(opts: Scope & { currency?: string } = {}): Promise<PaymentGatewayInfo[]> {
    const { channel } = resolveScope(opts);
    const currency = opts.currency ?? 'USD';
    try {
      return await withShortCache(cacheKeyParts('gateways', channel, currency), 300_000, () =>
        fetchPaymentGateways(channel, currency),
      );
    } catch {
      return [];
    }
  },

  /**
   * 某种支付方式对这笔订单是否可用、能省多少。
   * 浏览器走同域 BFF `/api/sf/payment/*`；Node 直连 COD_APP_URL。
   */
  async eligibility(
    method: PaymentMethodKind,
    input: EligibilityInput,
    scope: Scope = {},
  ): Promise<Eligibility> {
    const isBrowser = typeof window !== 'undefined';
    if (!isBrowser && !COD_APP_URL) return SKIPPED[method];
    const { channel } = resolveScope(scope);
    const body = JSON.stringify({
      saleorApiUrl: SALEOR_API_URL,
      channelSlug: channel,
      amount: input.amount ?? 0,
      email: input.email ?? null,
      userId: input.userId ?? null,
      currency: input.currency ?? null,
      warehouseIds: input.warehouseIds,
      variantIds: input.variantIds,
      lines: input.lines,
    });
    try {
      const url = isBrowser
        ? `/api/sf/payment/${method}`
        : `${COD_APP_URL}${ENDPOINT[method]}`;
      let res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        cache: 'no-store',
      });
      // 静态站无 BFF：回退直连支付应用（需 NEXT_PUBLIC_COD_APP_URL）
      if (isBrowser && COD_APP_URL && (res.status === 404 || res.status === 405)) {
        res = await fetch(`${COD_APP_URL}${ENDPOINT[method]}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          cache: 'no-store',
        });
      }
      return (await res.json()) as Eligibility;
    } catch {
      return {
        visible: false,
        selectable: false,
        allowed: false,
        error: `${method} eligibility unavailable`,
      };
    }
  },

  /** 可用时返回这笔订单该套用的优惠券，否则 null */
  async promoCode(
    method: PaymentMethodKind,
    input: EligibilityInput,
    scope: Scope = {},
  ): Promise<string | null> {
    const isBrowser = typeof window !== 'undefined';
    if (!isBrowser && !COD_APP_URL) return null;
    const result = await payment.eligibility(method, input, scope);
    return (result.selectable ?? result.allowed) && result.promoCode ? result.promoCode : null;
  },
};
