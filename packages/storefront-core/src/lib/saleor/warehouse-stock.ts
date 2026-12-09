import { STOCK_APP_URL } from '@/lib/config';
import { stockRequest } from '@/lib/stock-public';
import type { Product } from '@/lib/saleor/types';

export type VariantWarehouseStock = {
  free: number;
  quantity: number;
  allocated: number;
  /** 查到真实库存行时为 true；未知时不应提示缺货 */
  known?: boolean;
  /** 插件折算后的展示库存（随机口味已按「任一具体口味有货」处理） */
  displayFree?: number;
  /** 插件判定的缺货/预售标记 */
  outOfStock?: boolean;
};

/**
 * 展示用库存：优先渠道仓真实可用；否则回退 quantityAvailable。
 * 关闭 Track Inventory 后 quantityAvailable 常为 null，必须靠仓存。
 */
export function resolveDisplayStock(variant: {
  quantityAvailable?: number | null;
  warehouseQuantityFree?: number | null;
}): number | undefined {
  if (
    variant.warehouseQuantityFree !== undefined &&
    variant.warehouseQuantityFree !== null
  ) {
    return variant.warehouseQuantityFree;
  }
  if (
    variant.quantityAvailable !== undefined &&
    variant.quantityAvailable !== null
  ) {
    return variant.quantityAvailable;
  }
  return undefined;
}

/** 插件单次最多处理 300 个变体，超出就分批 */
const STOCK_APP_BATCH = 250;

async function fetchViaStockApp(
  channel: string,
  variantIds: string[],
): Promise<Record<string, VariantWarehouseStock> | null> {
  if (!STOCK_APP_URL || variantIds.length === 0) return null;
  const batches: string[][] = [];
  for (let i = 0; i < variantIds.length; i += STOCK_APP_BATCH) {
    batches.push(variantIds.slice(i, i + STOCK_APP_BATCH));
  }
  const parts = await Promise.all(
    batches.map((ids) => fetchStockAppBatch(channel, ids)),
  );
  // 任一批失败视为未知，交给后备通道，避免把查不到误报成缺货
  if (parts.some((part) => !part)) return null;
  return Object.assign({}, ...parts) as Record<string, VariantWarehouseStock>;
}

async function fetchStockAppBatch(
  channel: string,
  variantIds: string[],
): Promise<Record<string, VariantWarehouseStock> | null> {
  const body = JSON.stringify({ channel, variantIds });

  try {
    const res = await stockRequest('warehouse-availability', {
      method: 'POST',
      body,
      cache: 'no-store',
    });
    if (!res?.ok) return null;
    const json = (await res.json()) as {
      byVariantId?: Record<string, VariantWarehouseStock>;
    };
    return json.byVariantId ?? null;
  } catch {
    return null;
  }
}

export async function fetchVariantWarehouseFree(
  channel: string,
  variantIds: string[],
): Promise<Record<string, VariantWarehouseStock>> {
  const unique = [...new Set(variantIds.filter(Boolean))];
  if (unique.length === 0) return {};

  // 只问 Stock 插件的公开接口：前台不持有任何 Saleor 管理令牌或插件密钥
  return (await fetchViaStockApp(channel, unique)) ?? {};
}

/** 仅在确认查到仓存行时写入；未知则保留 Saleor 原字段，避免误报缺货 */
export async function enrichProductWithWarehouseStock(
  product: Product | null,
  channel: string,
): Promise<Product | null> {
  if (!product?.variants?.length) return product;
  const ids = product.variants.map((v) => v.id);
  const byId = await fetchVariantWarehouseFree(channel, ids);
  if (Object.keys(byId).length === 0) return product;

  return {
    ...product,
    variants: product.variants.map((v) => {
      const row = byId[v.id];
      if (!row || row.known !== true) return v;
      return { ...v, warehouseQuantityFree: row.displayFree ?? row.free };
    }),
  };
}

/** 仅明确 known 且展示库存 &lt;1 才算缺货提示 */
export function isWarehouseOutOfStock(
  row?: VariantWarehouseStock | null,
): boolean {
  if (!row || row.known !== true) return false;
  if (row.outOfStock !== undefined) return row.outOfStock;
  const free = row.displayFree ?? row.free;
  return free < 1;
}

type StockVariantFields = {
  id: string;
  quantityAvailable?: number | null;
  warehouseQuantityFree?: number | null;
};

/** 把插件返回写入 variants；仅 known 行覆盖 */
export function applyWarehouseStockMap<T extends StockVariantFields>(
  variants: T[] | null | undefined,
  byId: Record<string, VariantWarehouseStock>,
): T[] | null | undefined {
  if (!variants?.length) return variants;
  return variants.map((v) => {
    const row = byId[v.id];
    if (!row || row.known !== true) return v;
    return { ...v, warehouseQuantityFree: row.displayFree ?? row.free };
  });
}

/**
 * 静态页打开后、仓存尚未返回前：若还没有 warehouseQuantityFree，
 * 先藏掉 Saleor 的 quantityAvailable，避免关追踪后的假「有货」闪一下。
 */
export function suppressUnverifiedQuantityAvailable<
  T extends { variants?: StockVariantFields[] | null },
>(product: T): T {
  const variants = product.variants;
  if (!variants?.length) return product;
  if (variants.some((v) => v.warehouseQuantityFree != null)) return product;
  return {
    ...product,
    variants: variants.map((v) => ({ ...v, quantityAvailable: null })),
  };
}

/** 列表商品写入渠道仓可用；关 Track Inventory 后 quantityAvailable 不可靠 */
export async function enrichProductListWithWarehouseStock<
  T extends { variants?: StockVariantFields[] | null },
>(products: T[], channel: string): Promise<T[]> {
  if (products.length === 0) return products;
  const ids = [
    ...new Set(
      products.flatMap((p) => (p.variants ?? []).map((v) => v.id).filter(Boolean)),
    ),
  ];
  if (ids.length === 0) return products;

  const byId = await fetchVariantWarehouseFree(channel, ids);
  if (Object.keys(byId).length === 0) return products;

  return products.map((p) => {
    const variants = applyWarehouseStockMap(p.variants, byId);
    if (!variants) return p;
    return { ...p, variants };
  });
}
