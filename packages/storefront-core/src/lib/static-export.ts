/**
 * 静态打包（scripts/build-static.mjs）专用开关。
 *
 * 静态打包按「市场」各构建一次：一次构建 = 一个市场（STATIC_MARKET），
 * 构建期没有请求头/cookie，所以市场和语言都按该市场默认值固定下来，
 * 与「不带 cookie 的爬虫」今天拿到的页面一致。
 *
 * 正常 `next build` / `next start` 不设这些变量，行为完全不变。
 */

export const IS_STATIC_EXPORT = process.env.STATIC_EXPORT === '1';

/** 本次静态构建的市场段：default（国际站无前缀）、jp、pl、hu … */
export function getStaticMarket(): string {
  return (process.env.STATIC_MARKET ?? 'default').trim().toLowerCase() || 'default';
}
