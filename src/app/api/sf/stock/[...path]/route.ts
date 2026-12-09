import { NextRequest, NextResponse } from 'next/server';
import { STOCK_APP_URL } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set([
  'storefront-config',
  'warehouse-availability',
  'free-shipping-threshold',
  'delivery-estimate',
  'sitemap',
  'deal-lookup',
]);

/**
 * 同域 BFF：浏览器 → /api/sf/stock/* → addon（带 x-lynk-stock-key）。
 * 密钥只存在于 Node 环境，不进前端包。
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx, 'GET');
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx, 'POST');
}

async function proxy(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
  method: 'GET' | 'POST',
) {
  if (!STOCK_APP_URL) {
    return NextResponse.json({ error: 'stock app not configured' }, { status: 503 });
  }

  const { path: parts } = await ctx.params;
  const name = parts?.[0]?.trim();
  if (!name || !ALLOWED.has(name) || (parts?.length ?? 0) > 1) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const key = process.env.LYNK_STOCK_INTERNAL_KEY?.trim();
  const search = req.nextUrl.search || '';
  // 插件只有 /api/public/<name>（内部接口靠 x-lynk-stock-key 区分），不能再走旧 /api/<name>
  const target = `${STOCK_APP_URL}/api/public/${name}${search}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (key) headers['x-lynk-stock-key'] = key;

  let body: string | undefined;
  if (method === 'POST') {
    body = await req.text();
    headers['Content-Type'] = 'application/json';
  }

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body,
      cache: 'no-store',
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'stock upstream unavailable' }, { status: 502 });
  }
}
