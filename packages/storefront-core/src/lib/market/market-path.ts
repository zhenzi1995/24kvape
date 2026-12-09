import {
  DEFAULT_MARKET_SEGMENT,
  isChannelUrlSegment,
  isValidMarketSegment,
  type MarketSegment,
} from '@/config/store.config';
import { brandKey } from '@/config/brand';

export const MARKET_HEADER = `x-${brandKey('market')}`;
/** 浏览器原始 pathname（rewrite 前），供顶栏 SSR 与客户端对齐 */
export const PATHNAME_HEADER = `x-${brandKey('pathname')}`;

/** 无前缀默认渠道（内部 rewrite 段，不出现在浏览器 URL） */
export const INTERNAL_DEFAULT_SEGMENT: MarketSegment = 'default';

export function isDefaultMarket(market: string): boolean {
  return market.toLowerCase() === INTERNAL_DEFAULT_SEGMENT;
}

/** 为站内路径加渠道前缀：default 无前缀，de → /de，jp → /jp */
export function localizePath(
  path: string,
  market: string = DEFAULT_MARKET_SEGMENT,
): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized.startsWith('/api')) return normalized;

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length > 0 && isValidMarketSegment(segments[0]!)) {
    const rest = segments.slice(1).join('/');
    return localizePath(rest ? `/${rest}` : '/', segments[0]!);
  }

  const m = market.toLowerCase();
  if (isChannelUrlSegment(m)) {
    if (normalized === '/') return `/${m}`;
    return `/${m}${normalized}`;
  }
  return normalized;
}

/** 去掉 URL / 内部路径中的渠道前缀 */
export function stripMarketPrefix(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && isValidMarketSegment(segments[0]!)) {
    const rest = segments.slice(1).join('/');
    return rest ? `/${rest}` : '/';
  }
  return pathname || '/';
}

/** 从浏览器 pathname 解析渠道段 */
export function getMarketFromPathname(pathname: string): MarketSegment {
  const segment = pathname.split('/').filter(Boolean)[0]?.toLowerCase();
  if (segment && isChannelUrlSegment(segment)) return segment as MarketSegment;
  return DEFAULT_MARKET_SEGMENT;
}

/** 切换渠道时保留子路径 */
export function replaceMarketInPath(pathname: string, newMarket: string): string {
  const inner = stripMarketPrefix(pathname);
  return localizePath(inner, newMarket);
}
