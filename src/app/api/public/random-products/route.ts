import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/config/brand';
import {
  STORE_CHANNELS,
  type ChannelSlug,
  getLocalMarketCountries,
} from '@/config/store.config';
import { LANGUAGE_LABELS } from '@/config/markets.catalog';
import { fetchAllProductsCached } from '@/lib/saleor/all-products-cache';
import { fetchProductBySlug } from '@/lib/saleor/queries';
import { buildAttributeSpecs } from '@/lib/saleor/product-detail-fields';
import { parseProductDescription } from '@/lib/saleor/product-description';
import type { ProductListItem } from '@/lib/saleor/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_COUNT = 20;

function expectedKey(): string | undefined {
  return (
    process.env.CONTENT_PRODUCTS_INTERNAL_KEY?.trim() ||
    process.env.RANDOM_PRODUCTS_INTERNAL_KEY?.trim() ||
    process.env.LYNK_STOCK_INTERNAL_KEY?.trim() ||
    undefined
  );
}

function authorize(req: NextRequest): boolean {
  const expected = expectedKey();
  if (!expected) {
    // 未配密钥时仅允许本机开发，避免裸奔
    const host = req.headers.get('host') || '';
    return host.startsWith('localhost') || host.startsWith('127.0.0.1');
  }
  const headerKey =
    req.headers.get('x-internal-key')?.trim() ||
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  return Boolean(headerKey && headerKey === expected);
}

function pickRandom<T>(arr: T[]): T | null {
  if (!arr.length) return null;
  return arr[Math.floor(Math.random() * arr.length)] ?? null;
}

function enabledChannels(): ChannelSlug[] {
  const locals = getLocalMarketCountries().map((c) => c.channelSlug as ChannelSlug);
  const set = new Set<ChannelSlug>(['hub-market', ...locals]);
  return [...set].filter((slug) => Boolean(STORE_CHANNELS[slug]));
}

function languageForChannel(channel: ChannelSlug): { code: string; label: string } {
  const cfg = STORE_CHANNELS[channel];
  const code = cfg?.defaultLanguage || 'en';
  const label =
    (LANGUAGE_LABELS as Record<string, string>)[code] ||
    code;
  return { code, label };
}

function specsFromListItem(product: ProductListItem): Record<string, string> {
  const out: Record<string, string> = {};
  for (const attr of product.attributes ?? []) {
    const key = (attr.attribute.slug || attr.attribute.name || '').trim();
    if (!key) continue;
    const val = (attr.values ?? [])
      .map((v) => (v.plainText || v.name || '').trim())
      .filter(Boolean)
      .join(', ');
    if (val) out[key] = val;
  }
  return out;
}

type RandomProduct = {
  id: string;
  domain: string;
  channel: string;
  product: string;
  name: string;
  description: string;
  Specifications: Record<string, string>;
  language: string;
  locale: string;
  thumbnail?: string | null;
};

async function buildOne(
  channel: ChannelSlug,
  listItem: ProductListItem,
  domain: string,
): Promise<RandomProduct> {
  const { code, label } = languageForChannel(channel);
  let description = '';
  let specs = specsFromListItem(listItem);
  try {
    const detail = await fetchProductBySlug(listItem.slug, channel, code);
    if (detail) {
      const parsed = parseProductDescription(detail.description || '');
      description = (parsed.plain || detail.seoDescription || '').trim();
      const rows = buildAttributeSpecs(detail);
      if (rows.length) {
        specs = Object.fromEntries(rows.map((r) => [r.key, r.val]));
      }
    }
  } catch {
    /* 列表字段兜底 */
  }

  return {
    id: `${domain}-${channel}-${listItem.slug}`,
    domain,
    channel,
    product: listItem.slug,
    name: listItem.name,
    description,
    Specifications: specs,
    language: label,
    locale: code,
    thumbnail: listItem.thumbnail?.url || null,
  };
}

async function sampleProducts(count: number, domainHint?: string): Promise<RandomProduct[]> {
  const domain = (domainHint || BRAND.domain || BRAND.publicHost || 'localhost')
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
  const channels = enabledChannels();
  if (!channels.length) return [];

  const poolByChannel = new Map<ChannelSlug, ProductListItem[]>();
  await Promise.all(
    channels.map(async (channel) => {
      try {
        const list = await fetchAllProductsCached(channel);
        if (list.length) poolByChannel.set(channel, list);
      } catch {
        /* skip channel */
      }
    }),
  );

  const usable = [...poolByChannel.keys()];
  if (!usable.length) return [];

  const out: RandomProduct[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < count && guard < count * 8) {
    guard += 1;
    const channel = pickRandom(usable);
    if (!channel) break;
    const pool = poolByChannel.get(channel) || [];
    const item = pickRandom(pool);
    if (!item?.slug) continue;
    const key = `${channel}:${item.slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(await buildOne(channel, item, domain));
  }
  return out;
}

async function parseCount(req: NextRequest): Promise<{ count: number; domain?: string }> {
  let count = 5;
  let domain: string | undefined;
  if (req.method === 'POST') {
    try {
      const body = (await req.json()) as { count?: number; n?: number; domain?: string };
      count = Number(body.count ?? body.n ?? 5) || 5;
      domain = body.domain?.trim() || undefined;
    } catch {
      /* empty body ok */
    }
  } else {
    const n = req.nextUrl.searchParams.get('count') || req.nextUrl.searchParams.get('n');
    count = Number(n) || 5;
    domain = req.nextUrl.searchParams.get('domain') || undefined;
  }
  return { count: Math.min(Math.max(count, 1), MAX_COUNT), domain };
}

/**
 * 内部随机产品接口（给 pl AI 任务当「数据接口」用）。
 * POST/GET /api/public/random-products
 * Header: X-Internal-Key: <CONTENT_PRODUCTS_INTERNAL_KEY>
 */
export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}

async function handle(req: NextRequest) {
  if (!authorize(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  try {
    const { count, domain } = await parseCount(req);
    const items = await sampleProducts(count, domain);
    return NextResponse.json(items, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'sample failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
