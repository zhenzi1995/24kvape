/**
 * 商品 / 秒杀相关 hooks 入口（写前台只 import 这里即可）
 *
 * @example
 * import { useFlashDealProducts, useStorefrontOps } from '@/hooks/catalog';
 */
export { useFlashDealProducts } from './useFlashDealProducts';
export type {
  UseFlashDealProductsInput,
  UseFlashDealProductsResult,
} from './useFlashDealProducts';
export { useStorefrontOps, useStorefrontOpsForBanners, loadStorefrontOps } from './useStorefrontOps';
export { useLiveWarehouseProductList } from './useLiveWarehouseStock';
