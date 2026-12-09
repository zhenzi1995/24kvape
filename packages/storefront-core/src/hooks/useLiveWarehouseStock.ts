'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Product, ProductListItem } from '@/lib/saleor/types';
import {
  applyWarehouseStockMap,
  enrichProductListWithWarehouseStock,
  enrichProductWithWarehouseStock,
  suppressUnverifiedQuantityAvailable,
} from '@/lib/saleor/warehouse-stock';

/**
 * 详情页：打开后向 Stock 插件拉渠道仓可用。
 * 静态导出把库存写进 HTML 会过期；这里每次进页刷新，日更库存不必重打包。
 */
export function useLiveWarehouseProduct(
  product: Product,
  channel: string,
): Product {
  const [live, setLive] = useState<Product>(() =>
    suppressUnverifiedQuantityAvailable(product),
  );

  useEffect(() => {
    setLive(suppressUnverifiedQuantityAvailable(product));
    let cancelled = false;
    void enrichProductWithWarehouseStock(product, channel)
      .then((next) => {
        if (!cancelled) setLive(next ?? product);
      })
      .catch(() => {
        if (!cancelled) setLive(product);
      });
    return () => {
      cancelled = true;
    };
  }, [product, channel]);

  return live;
}

/**
 * 列表页：对首屏/已加载商品批量刷新仓存（与详情同一公开接口）。
 */
export function useLiveWarehouseProductList<T extends ProductListItem>(
  products: T[],
  channel: string,
): T[] {
  const signature = useMemo(
    () =>
      products
        .map(
          (p) =>
            `${p.id}:${(p.variants ?? []).map((v) => v.id).join(',')}`,
        )
        .join('|'),
    [products],
  );

  const [live, setLive] = useState<T[]>(products);

useEffect(() => {
    setLive(products);
    if (products.length === 0) return;
    let cancelled = false;
    void enrichProductListWithWarehouseStock(products, channel)
      .then((next) => {
        if (!cancelled) setLive(next);
      })
      .catch(() => {
        if (!cancelled) setLive(products);
      });
    return () => {
      cancelled = true;
    };
  }, [products, signature, channel]);

  return live;
}

/** 单商品变体上覆盖仓存（快速加购等已有 byId 时用） */
export function mergeWarehouseIntoProduct(
  product: Product,
  byId: Parameters<typeof applyWarehouseStockMap>[1],
): Product {
  const variants = applyWarehouseStockMap(product.variants, byId);
  if (!variants) return product;
  return { ...product, variants };
}
