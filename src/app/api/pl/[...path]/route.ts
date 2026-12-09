import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 同域 BFF：浏览器 → /api/pl/* → pl public-api（评论 / 内容引擎）。
 * 上游地址只用服务端 env，不进前端包。
 */
function upstreamBase(): string | null {
  const url =
    process.env.COMMENTS_API_URL?.trim() ||
    process.env.CONTENT_API_URL?.trim()?.replace(/\/content\/?$/, '') ||
    process.env.NEXT_PUBLIC_COMMENTS_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_CONTENT_API_URL?.trim()?.replace(/\/content\/?$/, '');
  return url ? url.replace(/\/$/, '') : null;
}

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const base = upstreamBase();
  if (!base) {
    return NextResponse.json({ error: 'content upstream not configured' }, { status: 503 });
  }

  const { path: parts } = await ctx.params;
  if (!parts?.length) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  // 只转发 public-api 下的公开路径，避免误代理到 Directus 管理面
  const root = parts[0];
  // content（含 neirong 简写）、comments、products
  if (root !== 'comments' && root !== 'content' && root !== 'products' && root !== 'neirong') {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const sub = parts.map(encodeURIComponent).join('/');
  const target = `${base}/${sub}${req.nextUrl.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP.has(lower)) return;
    if (lower === 'cookie') return;
    headers.set(key, value);
  });
  headers.set('Accept', headers.get('Accept') || 'application/json');

  let body: ArrayBuffer | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    });
    const outHeaders = new Headers();
    const contentType = upstream.headers.get('Content-Type');
    if (contentType) outHeaders.set('Content-Type', contentType);
    const retryAfter = upstream.headers.get('Retry-After');
    if (retryAfter) outHeaders.set('Retry-After', retryAfter);
    outHeaders.set('Cache-Control', 'private, no-store');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch {
    return NextResponse.json({ error: 'content upstream unavailable' }, { status: 502 });
  }
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}
