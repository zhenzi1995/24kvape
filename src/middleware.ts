/**
 * 仅供本地开发（next dev）使用：把「国际站无前缀」路由到内部 /default/…。
 * 生产是纯静态文件，scripts/build-static.mjs 构建时会把本文件整个剔除，
 * 站点地图、各市场前缀、安全头等全部由 nginx 静态配置负责。
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  getCountryByLegacyUrlSegment,
  isChannelUrlSegment,
  isValidMarketSegment,
} from '@/config/store.config';
import {
  INTERNAL_DEFAULT_SEGMENT,
  MARKET_HEADER,
  PATHNAME_HEADER,
  getMarketFromPathname,
} from '@/lib/market/market-path';

function withPathnameHeader(headers: Headers, pathname: string) {
  headers.set(PATHNAME_HEADER, pathname);
  return headers;
}

function rewriteWithMarket(request: NextRequest, internalPath: string, market: string) {
  const requestHeaders = withPathnameHeader(new Headers(request.headers), request.nextUrl.pathname);
  requestHeaders.set(MARKET_HEADER, market);
  const url = request.nextUrl.clone();
  url.pathname = internalPath;
  return NextResponse.rewrite(url, {
    request: { headers: requestHeaders },
  });
}

function redirectLegacyCountryUrl(
  request: NextRequest,
  restSegments: string[],
) {
  const restPath = restSegments.join('/');
  const url = request.nextUrl.clone();
  url.pathname = restPath ? `/${restPath}` : '/';
  // 渠道只走 URL，不再写入渠道/国家 cookie
  return NextResponse.redirect(url, 301);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname === '/_geo' ||
    pathname === '/favicon.ico' ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    const requestHeaders = new Headers(request.headers);
    const referer = request.headers.get('referer');
    if (referer) {
      try {
        const market = getMarketFromPathname(new URL(referer).pathname);
        if (isValidMarketSegment(market)) {
          requestHeaders.set(MARKET_HEADER, market);
        }
      } catch {
        /* ignore bad referer */
      }
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // SEO：旧列表地址永久跳转
  if (pathname === '/store' || pathname === '/products') {
    return NextResponse.redirect(new URL('/shop', request.url), 301);
  }
  const legacyList = pathname.match(/^\/([a-z]{2})\/(store|products)\/?$/i);
  if (legacyList) {
    return NextResponse.redirect(
      new URL(`/${legacyList[1].toLowerCase()}/shop`, request.url),
      301,
    );
  }

  const segments = pathname.split('/').filter(Boolean);
  const segment = segments[0]?.toLowerCase();

  // 旧 /eu → /de（一国一渠后欧元区以德国渠为代表兼容旧链）
  if (segment === 'eu') {
    const rest = segments.slice(1).join('/');
    const url = request.nextUrl.clone();
    url.pathname = rest ? `/de/${rest}` : '/de';
    return NextResponse.redirect(url, 301);
  }

  // 渠道 URL：/de、/hu、/jp 等及其子路径（一国一渠）
  if (segment && isChannelUrlSegment(segment)) {
    const requestHeaders = withPathnameHeader(new Headers(request.headers), pathname);
    requestHeaders.set(MARKET_HEADER, segment);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // 兼容残留：非渠道段的旧国家路径（当前已无）
  if (segment && getCountryByLegacyUrlSegment(segment)) {
    return redirectLegacyCountryUrl(request, segments.slice(1));
  }

  // 默认渠道：/、/user、/products → 内部 rewrite 到 /default/...
  const market = INTERNAL_DEFAULT_SEGMENT;
  const internalPath =
    pathname === '/' ? `/${market}` : `/${market}${pathname}`;
  return rewriteWithMarket(request, internalPath, market);
}

export const config = {
  // 排除 public 静态资源，避免 /favicon.ico 等被中间件处理成 404
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:ico|png|jpg|jpeg|gif|webp|avif|svg|woff2|txt|xml|json|map)$).*)',
  ],
};
