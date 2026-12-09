import type { ProductListItem } from '@/lib/saleor/types';
import { prefetchPdpProduct } from '@/lib/catalog/pdp-prefetch';
import { prefetchProductHeroImage } from '@/lib/runtime/prefetch-image';
import { prefetchQuickAdd } from '@/lib/cart/quick-add-cache';

const warmed = new Set<string>();

/** 仅「可悬停」的设备（桌面鼠标）才预热；手机滑动列表时不触发任何额外请求 */
function canHover(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

/** 桌面悬停商品时预热：主图 + 详情接口 + 口味弹框 + 路由；同一商品只做一次 */
export function warmProductEntry(
  product: ProductListItem,
  channelSlug: string,
  options?: {
    href?: string;
    prefetchRoute?: (href: string) => void;
  },
): void {
  if (!canHover()) return;
  const key = `${channelSlug}:${product.slug}`;
  if (warmed.has(key)) return;
  warmed.add(key);

  prefetchProductHeroImage(product.thumbnail?.url);
  void prefetchPdpProduct(product.slug, channelSlug);
  void prefetchQuickAdd(product.slug, channelSlug);
  if (options?.href && options.prefetchRoute) {
    options.prefetchRoute(options.href);
  }
}
