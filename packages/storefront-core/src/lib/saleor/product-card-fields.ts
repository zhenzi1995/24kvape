import type { LanguageCode } from '@/config/store.config';
import { PRODUCT_CARD_ATTR, PRODUCT_CARD_META } from '@/config/store.config';
import { translate } from '@/i18n/translate';
import type { ProductListItem } from '@/lib/saleor/types';

function metaMap(product: ProductListItem): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of product.metadata ?? []) {
    if (item.key && item.value != null) {
      map.set(item.key, item.value);
    }
  }
  return map;
}

export function getProductMetadata(
  product: ProductListItem,
  key: keyof typeof PRODUCT_CARD_META,
): string | null {
  const metaKey = PRODUCT_CARD_META[key];
  const value = metaMap(product).get(metaKey);
  return value?.trim() || null;
}

export function getProductAttribute(
  product: ProductListItem,
  slug: string,
): string | null {
  const attr = product.attributes?.find((a) => a.attribute.slug === slug);
  if (!attr?.values?.length) return null;

  const parts = attr.values
    .map((v) => (v.plainText ?? v.name ?? '').trim())
    .filter(Boolean);

  return parts.length > 0 ? parts.join(',') : null;
}

/** 卡片标题上方：子分类当品牌，类别用后台父分类名 */
export function getCardBrandAndCategory(product: ProductListItem): {
  brand: string | null;
  category: string | null;
} {
  const cat = product.category;
  const parentName = cat?.parent?.name?.trim() || '';
  const ownName = cat?.name?.trim() || '';
  if (parentName) {
    return { brand: ownName || null, category: parentName };
  }
  return { brand: null, category: ownName || null };
}

/** 亮点标签：读取「亮点」属性，按半角逗号拆分 */
export function getProductHighlights(product: ProductListItem): string[] {
  const raw = getProductAttribute(product, PRODUCT_CARD_ATTR.highlights);
  if (!raw) return [];

  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getProductDeliveryTag(product: ProductListItem): string | null {
  return getProductMetadata(product, 'deliveryTag');
}

/** 是否本地仓发货（metadata delivery_tag 或 trust_tags 含 local） */
export function isLocalWarehouseProduct(product: ProductListItem): boolean {
  const deliveryTag = getProductDeliveryTag(product);
  if (deliveryTag && /^local|本地仓|lokales?\s*lager/i.test(deliveryTag.trim())) {
    return true;
  }
  return getProductTrustTags(product).has('local');
}

export function getProductSoldCountValue(product: ProductListItem): number {
  const raw = getProductMetadata(product, 'soldCount');
  if (!raw) return 0;
  const num = Number(raw.replace(/,/g, ''));
  return Number.isNaN(num) ? 0 : num;
}

export type TrustTagKey =
  | 'cod'
  | 'online'
  | 'quality'
  | 'local'
  | 'taxfree'
  | 'fastdelivery';

const ALL_TRUST_TAGS: TrustTagKey[] = [
  'cod',
  'online',
  'quality',
  'local',
  'taxfree',
  'fastdelivery',
];

const DEFAULT_TRUST_TAGS: TrustTagKey[] = ['cod', 'online', 'quality'];

/**
 * 详情页价格上方的信任标签：由产品 metadata `trust_tags` 驱动。
 * 值为逗号分隔的 token；不设置时默认显示 3 个（货到付款/线上支付/质量保障）。
 */
export function getProductTrustTags(product: ProductListItem): Set<TrustTagKey> {
  const raw = getProductMetadata(product, 'trustTags');
  if (!raw) return new Set(DEFAULT_TRUST_TAGS);

  const tokens = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean) as TrustTagKey[];
  const valid = tokens.filter((t) => ALL_TRUST_TAGS.includes(t));
  return new Set(valid);
}

function parseCount(value: string | null): number | null | 'raw' {
  if (!value) return null;
  const num = Number(value.replace(/,/g, ''));
  return Number.isNaN(num) ? 'raw' : num;
}

function numberLocale(languageCode: LanguageCode): string {
  return languageCode === 'ja' ? 'ja-JP' : languageCode === 'en' ? 'en' : languageCode;
}

/** 紧凑计数：日语 ≥1万用「万」，其余 ≥1000 用千；不足则返回 null 由调用方走完整数字 */
function compactCount(
  num: number,
  languageCode: LanguageCode,
): { unit: 'wan' | 'k'; count: string } | null {
  if (languageCode === 'ja' && num >= 10000) {
    return { unit: 'wan', count: (num / 10000).toFixed(1).replace(/\.0$/, '') };
  }
  if (num >= 1000) {
    return { unit: 'k', count: (num / 1000).toFixed(1).replace(/\.0$/, '') };
  }
  return null;
}

export function formatSoldCount(
  value: string | null,
  languageCode: LanguageCode,
): string | null {
  const num = parseCount(value);
  if (num === null || num === 'raw') return value;
  const compact = compactCount(num, languageCode);
  if (compact) {
    return translate(
      languageCode,
      compact.unit === 'wan' ? 'product.soldWan' : 'product.soldK',
      { count: compact.count },
    );
  }
  return translate(languageCode, 'product.sold', {
    count: num.toLocaleString(numberLocale(languageCode)),
  });
}

export function formatReviewCount(
  value: string | null,
  languageCode: LanguageCode,
): string | null {
  const num = parseCount(value);
  if (num === null || num === 'raw') return value;
  const compact = compactCount(num, languageCode);
  if (compact) {
    return compact.unit === 'wan'
      ? translate(languageCode, 'product.soldWan', { count: compact.count })
      : `${compact.count}k`;
  }
  return num.toLocaleString(numberLocale(languageCode));
}
