/**
 * @24kvape/storefront-core
 *
 * 写前台推荐深路径 import（tsconfig paths）：
 *   `@/hooks/catalog`  `@/lib/catalog`  `@/sdk`  `@/contexts/...`
 *
 * 本 barrel 只做发现入口；业务别从这里大包导入。
 */

export {
  useFlashDealProducts,
  useStorefrontOps,
  useStorefrontOpsForBanners,
  loadStorefrontOps,
} from './hooks/catalog';
export type {
  UseFlashDealProductsInput,
  UseFlashDealProductsResult,
} from './hooks/catalog';

export {
  resolveFlashDealProducts,
  matchFakeDeal,
  listLiveDealsForChannel,
  resolveHomeBanners,
  sortProductGridItems,
} from './lib/catalog';
export type { ResolvedHomeBanner, DealMatchProduct, ProductGridSortBy } from './lib/catalog';
