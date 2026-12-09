import type { PaymentGatewayInfo } from '@/lib/saleor/payment';
import { isCodGateway } from '@/lib/saleor/cod-gateway';

export type StorePaymentMethod = 'cod' | 'bank';

export type CheckoutPayOption = {
  /** UI 唯一键 */
  key: string;
  /** Saleor payment gateway id（COD App） */
  gatewayId: string;
  /** App 内支付方式 */
  method: StorePaymentMethod;
  currencies: string[];
  /** 是否可选中（金额超范围时为 false，仍显示） */
  selectable: boolean;
  /** 不可选时的提示 */
  tip?: string | null;
};

/** 是否为 24kvape 支付 App（含 COD / 银行转账） */
export function isStorePaymentGateway(
  gateway: PaymentGatewayInfo | { id: string; name?: string },
): boolean {
  return isCodGateway(gateway);
}

export type MethodVisibility = {
  visible: boolean;
  selectable: boolean;
  tip?: string | null;
};

/**
 * 把单一 App gateway 展开为 COD + 银行转账选项。
 * 其它第三方网关原样保留。
 */
export function expandPaymentOptions(
  gateways: PaymentGatewayInfo[],
  opts: {
    cod?: MethodVisibility | null;
    bank?: MethodVisibility | null;
  },
): CheckoutPayOption[] {
  const result: CheckoutPayOption[] = [];
  let expandedStore = false;

  for (const gateway of gateways) {
    if (gateway.id.includes('gift-card')) {
      continue;
    }

    if (isStorePaymentGateway(gateway)) {
      if (expandedStore) continue;
      expandedStore = true;
      if (opts.cod?.visible) {
        result.push({
          key: `${gateway.id}::cod`,
          gatewayId: gateway.id,
          method: 'cod',
          currencies: gateway.currencies,
          selectable: Boolean(opts.cod.selectable),
          tip: opts.cod.tip ?? null,
        });
      }
      if (opts.bank?.visible) {
        result.push({
          key: `${gateway.id}::bank`,
          gatewayId: gateway.id,
          method: 'bank',
          currencies: gateway.currencies,
          selectable: Boolean(opts.bank.selectable),
          tip: opts.bank.tip ?? null,
        });
      }
      continue;
    }

    result.push({
      key: gateway.id,
      gatewayId: gateway.id,
      method: 'cod',
      currencies: gateway.currencies,
      selectable: true,
    });
  }

  return result;
}
