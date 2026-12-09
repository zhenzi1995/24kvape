import { isVariantOutOfStock } from '@/lib/saleor/stock';
import { resolveDisplayStock } from '@/lib/saleor/warehouse-stock';

export interface ProductListStockInfo {
  variantCount: number;
  allOutOfStock: boolean;
  showLowStock: boolean;
  minInStock?: number;
}

/** 列表页库存摘要（优先渠道仓 warehouseQuantityFree） */
export function getProductListStockInfo(
  variants?: Array<{
    quantityAvailable?: number | null;
    warehouseQuantityFree?: number | null;
  }> | null,
): ProductListStockInfo {
  if (!variants?.length) {
    return { variantCount: 0, allOutOfStock: false, showLowStock: false };
  }

  const stocks = variants.map((v) => resolveDisplayStock(v));
  const known = stocks.filter((s): s is number => s !== undefined && s !== null);

  if (known.length === 0) {
    return {
      variantCount: variants.length,
      allOutOfStock: false,
      showLowStock: false,
    };
  }

  const inStock = known.filter((s) => !isVariantOutOfStock(s));
  const allKnown = known.length === variants.length;
  const allOutOfStock = allKnown && inStock.length === 0;
  const minInStock = inStock.length ? Math.min(...inStock) : undefined;
  const showLowStock =
    !allOutOfStock &&
    minInStock !== undefined &&
    minInStock > 0 &&
    minInStock <= 10;

  return {
    variantCount: variants.length,
    allOutOfStock,
    showLowStock,
    minInStock,
  };
}
