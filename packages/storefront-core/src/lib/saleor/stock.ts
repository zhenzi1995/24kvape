import { resolveDisplayStock } from '@/lib/saleor/warehouse-stock';

/** 已知库存且不足 1 件视为无货（仍可预售下单） */
export function isVariantOutOfStock(stock?: number | null): boolean {
  return stock !== undefined && stock !== null && stock < 1;
}

/**
 * 加购数量上限。
 * 无货时仍允许下单（预售），上限用 fallbackMax；
 * 有货时不超过实际库存。
 */
export function variantMaxQuantity(stock?: number | null, fallbackMax = 100): number {
  if (stock === undefined || stock === null || stock < 1) return fallbackMax;
  return Math.min(fallbackMax, stock);
}

/**
 * 随机口味等「展示库存」的折算在 Stock 插件里完成（见插件 warehouse-availability），
 * 前台只读结果：warehouseQuantityFree 已是折算后的值。
 */
export { resolveDisplayStock };
