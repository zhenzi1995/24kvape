/**
 * 本地市场开关（前台）
 *
 * 在 Saleor 建好 `{国家码小写}-market` 渠道后，把国家码加进这里即可上线前台，
 * 不必再改 store.config / 语言 / locale 多处注释。
 *
 * 约定：
 * - 渠道 slug = `{code小写}-market`（如 sk-market）
 * - URL = `/{code小写}`（如 /sk）
 * - 目录与语言包见 markets.catalog.ts
 */
export const ENABLED_LOCAL_MARKET_CODES = [
  'JP',
  'PL',
  'HU',
  'HR',
  'SK',
  'SI',
] as const;

export type EnabledLocalMarketCode = (typeof ENABLED_LOCAL_MARKET_CODES)[number];
