import { isVariantOutOfStock } from '@/lib/saleor/stock';
import { buildVariantOptions } from '@/lib/saleor/product-detail-fields';

export const SUMMARY_MAX_LEN = 10;
export const LOW_STOCK_THRESHOLD = 5;

export function pickDefaultVariantId(
  options: ReturnType<typeof buildVariantOptions>,
): string {
  const inStock = options.find((o) => !isVariantOutOfStock(o.stock));
  return inStock?.id ?? options[0]?.id ?? '';
}

/** 去掉与品名重复的描述正文 */
export function buildDisplaySubtitle(plain: string, productName: string): string {
  if (!plain.trim()) return '';
  const compact = plain.replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  const normalizedName = productName.trim().toLowerCase();
  if (compact.toLowerCase() === normalizedName) return '';
  return compact;
}

