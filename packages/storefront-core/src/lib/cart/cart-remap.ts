import type { CartItem } from '@/contexts/CartContext';
import { buildCartItemFromVariant } from '@/lib/cart/build-cart-item';
import type { QuickAddOption, QuickAddProduct } from '@/lib/saleor/product-quick-add';

/** 按原行口味名尽量对齐新渠道变体；对不上就取有货的第一个 */
export function matchQuickAddOption(
  product: QuickAddProduct,
  variantName?: string | null,
): QuickAddOption | null {
  const options = product.optionGroups.flatMap((g) => g.options);
  if (options.length === 0) return null;
  const needle = variantName?.trim().toLowerCase();
  if (needle) {
    const exact = options.find((o) => o.label.trim().toLowerCase() === needle);
    if (exact) return exact;
    const soft = options.find(
      (o) =>
        o.label.toLowerCase().includes(needle) ||
        needle.includes(o.label.trim().toLowerCase()),
    );
    if (soft) return soft;
  }
  return options.find((o) => !o.outOfStock) ?? options[0] ?? null;
}

/** 把一行改写成目标渠道货架上的同款（价币种 / variant / sourceChannel） */
export function remapCartItemToProduct(
  item: CartItem,
  product: QuickAddProduct,
  channelSlug: string,
): CartItem {
  const option = matchQuickAddOption(product, item.variantName);
  const amount = option?.price.amount ?? product.price.amount;
  const currency = option?.price.currency ?? product.price.currency;
  return {
    ...buildCartItemFromVariant({
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      variantId: option?.variantId,
      variantLabel: option?.label ?? item.variantName,
      amount,
      currency,
      quantity: item.quantity,
      imageUrl: option?.imageUrl ?? product.thumbnail ?? item.imageUrl,
      emoji: item.emoji,
      bg: item.bg,
      presale: Boolean(option?.outOfStock),
      sourceChannel: product.sourceChannel ?? channelSlug,
    }),
  };
}

