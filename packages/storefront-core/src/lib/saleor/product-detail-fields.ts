import type { Product } from '@/lib/saleor/types';
import { parseProductDescription } from '@/lib/saleor/product-description';
import { resolveDisplayStock } from '@/lib/saleor/stock';
import { normalizeSaleorMediaUrl } from '@/lib/saleor/thumbnail-url';

export interface GalleryItem {
  url: string;
  alt: string;
}

export function buildProductGallery(product: Product): GalleryItem[] {
  const seen = new Set<string>();
  const items: GalleryItem[] = [];

  const push = (url?: string | null, alt?: string | null) => {
    const normalized = url ? normalizeSaleorMediaUrl(url) : '';
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    items.push({ url: normalized, alt: alt ?? product.name });
  };

  push(product.thumbnail?.url, product.thumbnail?.alt);
  for (const m of product.media ?? []) {
    if (m.type === 'IMAGE' || !m.type) {
      push(m.url, m.alt);
    }
  }

  return items;
}

function isEmptyAttributeValue(raw: string): boolean {
  const v = raw.trim();
  if (!v) return true;
  // 占位符不当有效规格
  return /^(?:[-–—_/]|n\/?a|null|undefined|无|暂无)$/i.test(v);
}

function attributeValueHasRichText(
  value: NonNullable<Product['attributes']>[number]['values'][number],
): boolean {
  const raw = (
    value.translation?.richText ??
    value.richText ??
    ''
  ).trim();
  if (!raw) return false;
  const { html, plain } = parseProductDescription(raw);
  return Boolean(html.trim() || plain.trim());
}

/** 取指定 slug 的 RICH_TEXT 属性 HTML（优先翻译） */
export function getAttributeRichHtml(
  product: Product,
  slug: string,
): string {
  const attr = product.attributes?.find((a) => a.attribute.slug === slug);
  if (!attr) return '';
  for (const value of attr.values ?? []) {
    const raw = (
      value.translation?.richText ??
      value.richText ??
      ''
    ).trim();
    if (!raw) continue;
    const { html } = parseProductDescription(raw);
    if (html.trim()) return html;
  }
  return '';
}

function looksLikeHtml(raw: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(raw);
}

/**
 * PLAIN_TEXT 里塞了整段 HTML 时（如属性 text）取出可渲染内容。
 * 非 HTML 纯文本返回空，避免把普通短文当详情 HTML。
 */
export function getAttributePlainHtml(
  product: Product,
  slug: string,
): string {
  const attr = product.attributes?.find((a) => a.attribute.slug === slug);
  if (!attr) return '';
  for (const value of attr.values ?? []) {
    const raw = (
      value.translation?.plainText ??
      value.plainText ??
      value.translation?.name ??
      value.name ??
      ''
    ).trim();
    if (!raw || !looksLikeHtml(raw)) continue;
    const { html } = parseProductDescription(raw);
    if (html.trim()) return html;
  }
  return '';
}

/**
 * 详情区：属性 details（RICH_TEXT 或 PLAIN_TEXT 内 HTML）→ text → 调用方再拼 SEO。
 * Dashboard 可能把 details 设成 PLAIN_TEXT 直接存 HTML，不能只读 richText。
 */
export function getProductDetailHtml(product: Product): string {
  return (
    getAttributeRichHtml(product, 'details') ||
    getAttributePlainHtml(product, 'details') ||
    getAttributePlainHtml(product, 'text') ||
    ''
  );
}

/** 仅返回有有效值的纯文本属性；RICH_TEXT / HTML 正文不进 key-value 规格表 */
export function buildAttributeSpecs(product: Product): { key: string; val: string }[] {
  const rows: { key: string; val: string }[] = [];

  for (const attr of product.attributes ?? []) {
    const key = (
      attr.attribute.translation?.name ??
      attr.attribute.name ??
      attr.attribute.slug ??
      ''
    ).trim();
    if (!key) continue;

    // 富文本属性（如 details / specifications）不进 key-value 规格表
    if ((attr.values ?? []).some(attributeValueHasRichText)) continue;

    const parts = (attr.values ?? [])
      .map((v) => {
        // Saleor 常把纯文本属性的译文写在 translation.name
        const translated = (
          v.translation?.name ??
          v.translation?.plainText ??
          ''
        ).trim();
        if (translated) return translated;
        return (v.plainText ?? v.name ?? '').trim();
      })
      .filter((v) => !isEmptyAttributeValue(v))
      // HTML 正文（属性 text）不当成规格一行
      .filter((v) => !looksLikeHtml(v));
    if (parts.length === 0) continue;

    rows.push({ key, val: parts.join(', ') });
  }

  return rows;
}

export interface VariantOption {
  id: string;
  label: string;
  sku?: string | null;
  stock?: number;
  imageUrl?: string;
  imageAlt?: string;
}

export function buildVariantOptions(product: Product): VariantOption[] {
  const variants = product.variants ?? [];
  if (variants.length === 0) return [];

  // 随机口味的库存已由 Stock 插件折算进 warehouseQuantityFree，这里直接用
  return variants.map((v, index) => {
    const image = v.media?.find((m) => m.type === 'IMAGE' || !m.type);
    const label =
      (typeof v.name === 'string' && v.name.trim()) ||
      (typeof v.sku === 'string' && v.sku.trim()) ||
      `Option ${index + 1}`;
    return {
      id: v.id,
      label,
      sku: v.sku,
      stock: resolveDisplayStock(v),
      imageUrl: image?.url
        ? normalizeSaleorMediaUrl(image.url)
        : undefined,
      imageAlt: image?.alt ?? label,
    };
  });
}
