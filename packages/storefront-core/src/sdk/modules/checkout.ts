import { getLocalMarketCountry, marketSegmentFromChannelSlug } from '@/config/store.config';
import { translate, translateCountryName } from '@/i18n/translate';
import { sanitizeCheckoutAddress } from '@/lib/address-fields';
import { getCachedEstimate, setCachedEstimate } from '@/lib/cart/checkout-estimate-cache';
import { localizePath } from '@/lib/market/market-path';
import { getOrderMin } from '@/lib/cart/quantity';
import { createAddress, type AddressInput } from '@/lib/saleor/account';
import { resolveSaleorToken } from '@/lib/saleor/auth';
import {
  addCheckoutPromoCode,
  attachCustomerToCheckout,
  completeCheckout,
  createCheckout,
  getCheckoutShippingMethods,
  updateCheckoutBillingAddress,
  updateCheckoutShippingAddress,
  updateCheckoutShippingMethod,
  type CheckoutLineInput,
} from '@/lib/saleor/checkout';
import { resolveCheckoutChannel } from '@/lib/saleor/global-products';
import { initializeCheckoutPayment } from '@/lib/saleor/payment';
import { isStorePaymentGateway } from '@/lib/saleor/payment-options';
import { ApiError, MessagesError } from '../errors';
import { resolveScope } from '../scope';
import type { AuthTokens, ResolvedScope, Scope } from '../types';
import { payment, type PaymentMethodKind } from './payment';

export type CheckoutLine = CheckoutLineInput & { lineTotal?: number };

export interface EstimateInput {
  lines: CheckoutLine[];
  address?: AddressInput;
  email?: string;
  shippingMethodId?: string;
}

export interface PayInput extends EstimateInput {
  address: AddressInput;
  gatewayId?: string;
  /** 支付应用内的方式：cod | bank */
  paymentMethod?: PaymentMethodKind;
  /** 登录用户下单成功后是否把地址存进地址簿，默认 true */
  saveAddress?: boolean;
}

export interface ShippingEstimate {
  shipping: { amount: number; currency: string } | null;
  total: { amount: number; currency: string } | null;
  shippingMethods: Array<{ id: string; name: string; price: { amount: number; currency: string } }>;
  errors: string[];
}

export interface PayResult {
  orderId?: string;
  orderNumber?: string;
  paymentMethod?: PaymentMethodKind;
  paymentData?: Record<string, unknown>;
}

/* ───────────────────────── 规则（数据来自 Stock 插件配置） ───────────────────────── */

/** 国际站结账兜底：收货国若有自己的本地渠道（JP/PL/HU…），拒绝并引导去本地站 */
function localMarketAddressError(
  scope: ResolvedScope,
  channel: string,
  address: AddressInput | undefined,
): string | null {
  if (channel !== 'hub-market' || !address?.country) return null;
  const local = getLocalMarketCountry(String(address.country));
  if (!local) return null;
  return translate(scope.lang, 'pay.addressUseLocalMarket', {
    country: translateCountryName(scope.lang, local),
    path: localizePath('/', marketSegmentFromChannelSlug(local.channelSlug)),
  });
}

function must<T extends { errors: string[] }>(result: T): T {
  if (result.errors.length) throw new MessagesError(result.errors);
  return result;
}

/** 解析结账渠道（国际站聚合多渠道商品时以商品来源渠道为准）+ 地址清洗 + 本地站拦截 */
function prepare(scope: Scope, input: EstimateInput) {
  const resolved = resolveScope(scope);
  const { channel, conflict } = resolveCheckoutChannel(resolved.channel, input.lines);
  if (conflict) throw new MessagesError([translate(resolved.lang, 'api.checkout.channelConflict')]);
  const address = input.address ? sanitizeCheckoutAddress(input.address) : undefined;
  const blocked = localMarketAddressError(resolved, channel, address);
  if (blocked) throw new MessagesError([blocked]);
  return { resolved, channel, address };
}

/** 建单 → （可选：绑定客户）→ 收货/账单地址 → 配送方式；estimate 和 pay 共用 */
async function buildCheckout(opts: {
  channel: string;
  input: EstimateInput;
  address: AddressInput;
  userToken?: string | null;
  noShippingMessage?: string;
}) {
  const { channel, input, address } = opts;
  const created = must(await createCheckout(channel, input.lines, input.email));
  if (!created.checkout) throw new MessagesError(created.errors);
  const checkoutId = created.checkout.id;

  if (opts.userToken) must(await attachCustomerToCheckout(checkoutId, opts.userToken));

  const shipped = must(await updateCheckoutShippingAddress(checkoutId, address));
  must(await updateCheckoutBillingAddress(checkoutId, address));

  const methods = await getCheckoutShippingMethods(checkoutId);
  if (!methods.length && opts.noShippingMessage) throw new MessagesError([opts.noShippingMessage]);

  let checkout = shipped.checkout ?? created.checkout;
  const methodId = input.shippingMethodId ?? methods[0]?.id;
  if (methodId) {
    const result = must(await updateCheckoutShippingMethod(checkoutId, methodId));
    checkout = result.checkout ?? checkout;
  }
  return { checkoutId, checkout, methods };
}

/* ───────────────────────────────── 对外方法 ───────────────────────────────── */

export const checkout = {
  /** 运费预估（不会产生订单；相同地址和商品 60 秒内走缓存）。错误放在 errors 里，不抛。 */
  async estimate(input: EstimateInput, scope: Scope = {}): Promise<ShippingEstimate> {
    const empty: ShippingEstimate = { shipping: null, total: null, shippingMethods: [], errors: [] };
    const resolved = resolveScope(scope);
    try {
      if (!input.lines?.length) {
        return { ...empty, errors: [translate(resolved.lang, 'api.checkout.noLines')] };
      }
      if (!input.address) return empty;

      const { channel, address } = prepare(scope, input);
      const cached = getCachedEstimate(channel, input.lines, address!);
      if (cached) return { ...cached, errors: [] };

      const built = await buildCheckout({ channel, input, address: address! });
      const payload = {
        shipping: built.checkout.shipping,
        total: built.checkout.total,
        shippingMethods: built.methods,
      };
      setCachedEstimate(channel, input.lines, address!, payload);
      return { ...payload, errors: [] };
    } catch (error) {
      const errors =
        error instanceof MessagesError
          ? error.errors
          : [translate(resolved.lang, 'api.checkout.unavailable')];
      return { ...empty, errors };
    }
  },

  /** 下单：建单 → 运费 → 优惠券 → 支付初始化 → 提交订单。失败抛 MessagesError。 */
  async pay(input: PayInput, scope: Scope = {}, auth?: AuthTokens): Promise<PayResult> {
    const resolved = resolveScope(scope);
    const t = (key: string) => translate(resolved.lang, key);
    try {
      if (!input.lines?.length) throw new MessagesError([t('api.checkout.noLines')]);

      // 整单起订量按渠道：国际站走批发门槛，本地渠道走零售门槛（数值来自插件配置）
      const { channel, address } = prepare(scope, input);
      const orderMin = getOrderMin(channel);
      const totalQty = input.lines.reduce((n, line) => n + (Number(line.quantity) || 0), 0);
      if (totalQty < orderMin) {
        throw new MessagesError([translate(resolved.lang, 'cart.minQtyToast', { qty: orderMin })]);
      }

      // 已登录必须绑定账户，否则订单不会出现在「我的订单」
      const userToken = auth
        ? ((await resolveSaleorToken(auth.accessToken, auth.idToken))?.token ?? null)
        : null;
      if (auth && !userToken) throw new MessagesError([t('auth.sessionExpired')], 401);

      const built = await buildCheckout({
        channel,
        input,
        address: address!,
        userToken,
        noShippingMessage: t('checkout.noShipping'),
      });
      let total = built.checkout.total.amount;

      const method: PaymentMethodKind | null =
        input.paymentMethod === 'bank' || input.paymentMethod === 'cod'
          ? input.paymentMethod
          : input.gatewayId && isStorePaymentGateway({ id: input.gatewayId })
            ? 'cod'
            : null;

      // 支付应用：按方式套用对应优惠券
      if (input.gatewayId && method) {
        const withVariant = input.lines.filter((line) => line.variantId);
        const lines = withVariant.map((line) => ({
          variantId: line.variantId as string,
          lineTotal: Number.isFinite(line.lineTotal) ? (line.lineTotal as number) : 0,
        }));
        const promoCode = await payment.promoCode(
          method,
          {
            amount: total,
            email: input.email,
            variantIds: lines.map((line) => line.variantId),
            lines,
          },
          { channel },
        );
        if (promoCode) {
          const promo = must(await addCheckoutPromoCode(built.checkoutId, promoCode));
          if (promo.checkout) total = promo.checkout.total.amount;
        }
      }

      let paymentData: Record<string, unknown> | undefined;
      if (input.gatewayId) {
        const init = must(
          await initializeCheckoutPayment(
            built.checkoutId,
            input.gatewayId,
            total,
            method ? { method } : undefined,
          ),
        );
        paymentData = init.data ?? undefined;
      }

      const order = must(await completeCheckout(built.checkoutId));
      if (userToken && input.saveAddress !== false) {
        await createAddress(userToken, address!, 'SHIPPING').catch(() => undefined);
      }
      return {
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        paymentMethod: method ?? undefined,
        paymentData,
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new MessagesError([t('api.checkout.unavailable')], 500);
    }
  },
};
