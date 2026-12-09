import { NextRequest, NextResponse } from 'next/server';
import { COD_APP_URL, SALEOR_API_URL } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['cod', 'bank']);

/**
 * 同域 BFF：浏览器 → /api/sf/payment/cod|bank → payment 应用 eligibility。
 * 浏览器不再直连 /payment。
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ method: string }> },
) {
  if (!COD_APP_URL) {
    return NextResponse.json({ error: 'payment app not configured' }, { status: 503 });
  }

  const { method } = await ctx.params;
  if (!ALLOWED.has(method)) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const target = `${COD_APP_URL}/api/public/${method}-eligibility`;
  try {
    const upstream = await fetch(target, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(SALEOR_API_URL ? { 'saleor-api-url': SALEOR_API_URL } : {}),
      },
      body: JSON.stringify(payload),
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
    return NextResponse.json({ error: 'payment upstream unavailable' }, { status: 502 });
  }
}
