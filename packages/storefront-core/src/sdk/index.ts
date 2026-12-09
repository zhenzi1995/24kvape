import { lazyModule } from './lazy';

/**
 * 前台访问「后端数据」的唯一入口：填参数，拿数据。
 *
 *   import { api } from '@/sdk';
 *   const page = await api.catalog.products({ category: 'bang' });
 *   const { byLine } = await api.stock.availability(lines);
 *   const item = await api.reviews.submit({ sku, rating, content }, auth);
 *
 * 约定：
 * - 渠道 / 语言不传就按当前页面自动推断，也可以在 scope（`{ channel, lang }`）里显式指定；
 * - 「查询」（catalog / stock / shop / geo / reviews 的读取）不抛错，失败返回 null 或空值；
 * - 「命令」（checkout.pay / reviews.submit / uploadImage / like …）失败抛 ApiError；
 * - 每个分组按需加载，第一次调用才下载对应实现，首屏只有这层薄壳；
 * - 后端地址（Saleor / Stock 插件 / 支付应用 / 评论系统）全部由 `@/lib/config` 配置，调用方无感。
 */
export const api = {
  catalog: lazyModule(() => import('./modules/catalog').then((m) => m.catalog)),
  stock: lazyModule(() => import('./modules/stock').then((m) => m.stock)),
  shop: lazyModule(() => import('./modules/shop').then((m) => m.shop)),
  payment: lazyModule(() => import('./modules/payment').then((m) => m.payment)),
  checkout: lazyModule(() => import('./modules/checkout').then((m) => m.checkout)),
  reviews: lazyModule(() => import('./modules/reviews').then((m) => m.reviews)),
  geo: lazyModule(() => import('./modules/geo').then((m) => m.geo)),
};

export { ApiError, MessagesError } from './errors';
export type { AuthTokens, Scope } from './types';
export type { ProductPage, QuickAddProductData } from './modules/catalog';
export type { FreeShippingOffer } from './modules/shop';
export type { AvailabilityLine, LineAvailability, VariantAvailability } from './modules/stock';
export type { Eligibility, EligibilityInput, PaymentMethodKind } from './modules/payment';
export type { EstimateInput, PayInput, PayResult, ShippingEstimate, CheckoutLine } from './modules/checkout';
