import type { CheckoutLineInput } from '@/lib/saleor/checkout';
import type { AddressInput } from '@/lib/saleor/account';

const ESTIMATE_TTL_MS = 60_000;

interface EstimateCacheEntry {
  expiresAt: number;
  payload: {
    shipping: { amount: number; currency: string };
    total: { amount: number; currency: string };
    shippingMethods: Array<{
      id: string;
      name: string;
      price: { amount: number; currency: string };
    }>;
  };
}

const estimateCache = new Map<string, EstimateCacheEntry>();

function linesKey(lines: CheckoutLineInput[]): string {
  return lines
    .map((line) => `${line.variantId ?? line.slug}:${line.quantity}`)
    .sort()
    .join('|');
}

function addressKey(address: AddressInput): string {
  return [
    address.country,
    address.postalCode,
    address.city,
    address.streetAddress1,
    address.streetAddress2 ?? '',
  ].join('|');
}

export function getCachedEstimate(
  channel: string,
  lines: CheckoutLineInput[],
  address: AddressInput,
): EstimateCacheEntry['payload'] | null {
  const key = `${channel}:${linesKey(lines)}:${addressKey(address)}`;
  const hit = estimateCache.get(key);
  if (!hit || hit.expiresAt < Date.now()) {
    estimateCache.delete(key);
    return null;
  }
  return hit.payload;
}

export function setCachedEstimate(
  channel: string,
  lines: CheckoutLineInput[],
  address: AddressInput,
  payload: EstimateCacheEntry['payload'],
): void {
  const key = `${channel}:${linesKey(lines)}:${addressKey(address)}`;
  estimateCache.set(key, { expiresAt: Date.now() + ESTIMATE_TTL_MS, payload });
  if (estimateCache.size > 200) {
    const oldest = estimateCache.keys().next().value;
    if (oldest) estimateCache.delete(oldest);
  }
}
