import type { PaymentGatewayInfo } from '@/lib/saleor/payment';
import { BRAND } from '@/config/brand';

const COD_HINTS = [
  ...BRAND.services.paymentAppIds,
  'saleor.payments',
  'saleor-payments',
  'payment.cod',
  'cash-on-delivery',
  'cash_on_delivery',
] as const;

export function isCodGateway(gateway: PaymentGatewayInfo | { id: string; name?: string }): boolean {
  const id = gateway.id.toLowerCase();
  const name = (gateway.name ?? '').toLowerCase();
  if (COD_HINTS.some((h) => id.includes(h.toLowerCase()) || name.includes(h.toLowerCase()))) {
    return true;
  }
  if (
    name.includes('cash on delivery') ||
    name.includes('货到付款') ||
    name.includes('代金引換') ||
    name.includes('saleor-payments') ||
    name.includes('saleor payments')
  ) {
    return true;
  }
  return false;
}
