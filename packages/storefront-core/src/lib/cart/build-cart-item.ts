import type { SaleorOrder, SaleorOrderLine } from '@/lib/saleor/account';
import type { CartItem } from '@/contexts/CartContext';

export function buildCartLineId(productId: string, variantKey: string): string {
  return `${productId}-${variantKey}`;
}

export function buildCartItemName(
  productName: string,
  variantLabel?: string | null,
): string {
  return variantLabel ? `${productName} · ${variantLabel}` : productName;
}

export function getOrderLineUnitPrice(
  line: SaleorOrderLine,
  order: SaleorOrder,
): { amount: number; currency: string; unitAmount: number } {
  if (line.unitPrice?.gross) {
    return {
      amount: line.unitPrice.gross.amount * line.quantity,
      currency: line.unitPrice.gross.currency,
      unitAmount: line.unitPrice.gross.amount,
    };
  }
  const totalQty = order.lines.reduce((sum, item) => sum + item.quantity, 0) || 1;
  const unitAmount = order.total.gross.amount / totalQty;
  return {
    amount: unitAmount * line.quantity,
    currency: order.total.gross.currency,
    unitAmount,
  };
}

export function buildCartItemFromOrderLine(
  line: SaleorOrderLine,
  order: SaleorOrder,
): Omit<CartItem, 'quantity'> & { quantity: number } | null {
  const productSlug = line.variant?.product?.slug;
  const variantId = line.variant?.id;
  if (!productSlug || !variantId) return null;

  const productId = line.variant?.product?.id ?? 'product';
  const linePrice = getOrderLineUnitPrice(line, order);

  return {
    id: buildCartLineId(productId, variantId),
    slug: productSlug,
    name: buildCartItemName(line.productName, line.variantName),
    productName: line.productName,
    variantName: line.variantName,
    amount: linePrice.unitAmount,
    currency: linePrice.currency,
    quantity: line.quantity,
    variantId,
    imageUrl: line.thumbnail?.url ?? null,
  };
}

export function buildCartItemFromVariant(input: {
  productId: string;
  slug: string;
  productName: string;
  variantId?: string | null;
  variantLabel?: string | null;
  amount: number;
  currency: string;
  quantity: number;
  imageUrl?: string | null;
  emoji?: string;
  bg?: string;
  presale?: boolean;
  sourceChannel?: string;
}): Omit<CartItem, 'quantity'> & { quantity: number } {
  const variantKey = input.variantId ?? 'default';
  return {
    id: buildCartLineId(input.productId, variantKey),
    slug: input.slug,
    name: buildCartItemName(input.productName, input.variantLabel),
    productName: input.productName,
    variantName: input.variantLabel ?? undefined,
    amount: input.amount,
    currency: input.currency,
    quantity: input.quantity,
    variantId: input.variantId ?? undefined,
    imageUrl: input.imageUrl ?? null,
    emoji: input.emoji,
    bg: input.bg,
    presale: input.presale,
    sourceChannel: input.sourceChannel,
  };
}
