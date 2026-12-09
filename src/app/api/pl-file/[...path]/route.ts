import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 同域代理 Directus /assets/*，避免评论图片仍指向 review.* 三方域名。
 */
function upstreamOrigin(): string | null {
  const api =
    process.env.COMMENTS_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_COMMENTS_API_URL?.trim() ||
    process.env.CONTENT_API_URL?.trim()?.replace(/\/content\/?$/, '') ||
    process.env.NEXT_PUBLIC_CONTENT_API_URL?.trim()?.replace(/\/content\/?$/, '');
  if (!api) return null;
  return api.replace(/\/public-api\/?$/, '').replace(/\/$/, '');
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const origin = upstreamOrigin();
  if (!origin) {
    return NextResponse.json({ error: 'content upstream not configured' }, { status: 503 });
  }

  const { path: parts } = await ctx.params;
  if (!parts?.length || parts[0] !== 'assets') {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const sub = parts.map(encodeURIComponent).join('/');
  const target = `${origin}/${sub}${req.nextUrl.search}`;

  try {
    const upstream = await fetch(target, {
      method: 'GET',
      headers: { Accept: req.headers.get('Accept') || '*/*' },
      cache: 'no-store',
    });
    const headers = new Headers();
    const contentType = upstream.headers.get('Content-Type');
    if (contentType) headers.set('Content-Type', contentType);
    const cacheControl = upstream.headers.get('Cache-Control');
    headers.set('Cache-Control', cacheControl || 'public, max-age=86400');
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: 'asset upstream unavailable' }, { status: 502 });
  }
}
