import type { ProductListItem } from '@/lib/saleor/types';
import { MOCK_PRODUCTS } from '@/lib/catalog/mock-products';

/** 仅开发调试时设为 true，生产环境应使用 Saleor 真实商品 */
export function isMockProductFallbackEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK_FALLBACK === 'true';
}

export function resolveProductList(
  saleorProducts: ProductListItem[],
  mockProducts: ProductListItem[] = MOCK_PRODUCTS,
): ProductListItem[] {
  if (saleorProducts.length > 0) return saleorProducts;
  if (isMockProductFallbackEnabled()) return mockProducts;
  return [];
}
