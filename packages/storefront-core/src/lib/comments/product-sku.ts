import type { ProductListItem } from '@/lib/saleor/types';

/** 评论系统 productSku：与 Saleor 商品 slug 对齐（后台 products.sku） */
export function getProductSku(product: Pick<ProductListItem, 'slug'>): string {
  return product.slug;
}
