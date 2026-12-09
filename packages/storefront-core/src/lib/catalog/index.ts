/**
 * 商品目录纯函数入口（无 React，SSR / 客户端都能用）
 *
 * @example
 * import { resolveFlashDealProducts, matchFakeDeal } from '@/lib/catalog';
 */
export { resolveFlashDealProducts } from './resolve-flash-deals';
export {
  matchFakeDeal,
  listLiveDealsForChannel,
  isFakeDealLive,
  getFakeDealRemainingMs,
  getFakeDealProgressPercent,
  resolveDealDiscountPercent,
  resolveDisplayCompareAt,
} from './fake-deals';
export type { DealMatchProduct } from './fake-deals';
export { resolveHomeBanners } from './home-banners';
export type { ResolvedHomeBanner } from './home-banners';
export {
  sortProductGridItems,
  type ProductGridSortBy,
} from './product-grid-sort';
