import type { LanguageCode } from '@/config/store.config';
import type { Money, Product, ProductListItem, ProductVariant } from '@/lib/saleor/types';
import { fetchProductBySlugAcrossChannels } from '@/lib/saleor/global-products';
import { fetchProductBySlug } from '@/lib/saleor/queries';
import { MOCK_PRODUCTS } from '@/lib/catalog/mock-products';
import { isMockProductFallbackEnabled } from '@/lib/saleor/product-source';
import { translate } from '@/i18n/translate';
import {
  formatSoldCount,
  getProductDeliveryTag,
  getProductHighlights,
  getProductMetadata,
} from '@/lib/saleor/product-card-fields';
import { resolveDeliveryLabel } from '@/lib/saleor/delivery-label';
import {
  isVariantOutOfStock,
  resolveDisplayStock,
} from '@/lib/saleor/stock';
import { enrichProductWithWarehouseStock } from '@/lib/saleor/warehouse-stock';

export interface QuickAddOption {
  id: string;
  label: string;
  variantId?: string;
  imageUrl?: string | null;
  price: Money;
  stock?: number;
  lowStock?: boolean;
  outOfStock?: boolean;
}

export interface QuickAddOptionGroup {
  slug: string;
  name: string;
  options: QuickAddOption[];
}

export interface QuickAddProduct {
  id: string;
  slug: string;
  name: string;
  thumbnail?: string | null;
  price: Money;
  compareAtPrice?: Money | null;
  soldLabel?: string;
  deliveryTag?: string;
  optionGroups: QuickAddOptionGroup[];
  /** 实际拉取商品的渠道（全球站可能跨渠道） */
  sourceChannel?: string;
}

const MOCK_FLAVOR_IDS = ['mango', 'watermelon', 'mint', 'blueberry', 'cola', 'strawberry'] as const;

function mockFlavorLabels(languageCode: LanguageCode): string[] {
  return MOCK_FLAVOR_IDS.map((id) => translate(languageCode, `pdp.flavor.${id}`));
}

const SPEC_PATTERN =
  /(\d+\s*ml|\d+\s*mg|\d+\s*%|type-?c|mAh|\d+\s*口|\d+\s*w|Ω|件套|颗装|可充电|通用|易更换|便携|×)/i;

type MockGroupKind = 'size' | 'nicotine' | 'flavor' | 'spec';

function classifyHighlight(token: string): MockGroupKind {
  const t = token.trim();
  if (/尼古丁|nicotine/i.test(t) || /\d+\s*mg|\d+\s*%/.test(t)) return 'nicotine';
  if (/^(通用|易更换|便携|可充电)$/.test(t)) return 'spec';
  if (SPEC_PATTERN.test(t)) return 'size';
  return 'flavor';
}

function mockOptionsForGroup(
  productId: string,
  slug: string,
  labels: string[],
  price: Money,
  lowStockIndex?: number,
): QuickAddOption[] {
  return labels.map((label, index) => ({
    id: `${productId}-${slug}-${index}`,
    label,
    price,
    stock: lowStockIndex === index ? 3 : 80,
    lowStock: lowStockIndex === index,
  }));
}

function buildMockOptionGroups(
  product: ProductListItem,
  price: Money,
  languageCode: LanguageCode,
): QuickAddOptionGroup[] {
  const t = (key: string) => translate(languageCode, key);
  const highlights = getProductHighlights(product);
  const buckets: Record<MockGroupKind, string[]> = {
    size: [],
    nicotine: [],
    flavor: [],
    spec: [],
  };

  for (const token of highlights) {
    const kind = classifyHighlight(token);
    if (kind === 'flavor') {
      buckets.flavor.push(token);
    } else if (kind === 'nicotine') {
      buckets.nicotine.push(token);
    } else if (kind === 'size') {
      buckets.size.push(token);
    } else {
      buckets.spec.push(token);
    }
  }

  const groups: QuickAddOptionGroup[] = [];

  if (buckets.size.length) {
    const labels = [...new Set(buckets.size)];
    groups.push({
      slug: 'size',
      name: t('quickAdd.group.size'),
      options: mockOptionsForGroup(product.id, 'size', labels, price),
    });
  }

  if (buckets.nicotine.length) {
    const base = buckets.nicotine[0];
    const extras = base.includes('35')
      ? ['50mg']
      : base.includes('5%')
        ? [t('quickAdd.nicotine.3pct')]
        : [];
    const labels = [...new Set([...buckets.nicotine, ...extras])];
    groups.push({
      slug: 'nicotine',
      name: t('quickAdd.group.nicotine'),
      options: mockOptionsForGroup(product.id, 'nicotine', labels, price),
    });
  }

  if (buckets.spec.length) {
    groups.push({
      slug: 'spec',
      name: t('quickAdd.group.spec'),
      options: mockOptionsForGroup(product.id, 'spec', [...new Set(buckets.spec)], price),
    });
  }

  const needsFlavor =
    buckets.flavor.length > 0 ||
    buckets.nicotine.length > 0 ||
    buckets.size.some((s) => /口|ml/i.test(s));

  if (needsFlavor) {
    const flavorLabels = buckets.flavor.length
      ? buckets.flavor
      : mockFlavorLabels(languageCode).slice(0, 5);
    groups.push({
      slug: 'flavor',
      name: t('quickAdd.group.flavor'),
      options: mockOptionsForGroup(product.id, 'flavor', flavorLabels, price, 0),
    });
  }

  if (groups.length === 0) {
    return [
      {
        slug: 'default',
        name: t('quickAdd.group.spec'),
        options: mockOptionsForGroup(product.id, 'default', [t('quickAdd.defaultOption')], price),
      },
    ];
  }

  return groups;
}

function variantImageUrl(variant: ProductVariant): string | null {
  const img = variant.media?.find((m) => m.type === 'IMAGE' || !m.type);
  return img?.url ?? null;
}

function mapVariantOption(
  variant: ProductVariant,
  fallbackPrice: Money,
): QuickAddOption {
  const price = variant.pricing?.price?.gross ?? fallbackPrice;
  const stock = resolveDisplayStock(variant);
  return {
    id: variant.id,
    label: variant.name,
    variantId: variant.id,
    imageUrl: variantImageUrl(variant),
    price,
    stock,
    lowStock: stock !== undefined && stock > 0 && stock <= 5,
    outOfStock: isVariantOutOfStock(stock),
  };
}

function buildOptionGroups(
  variants: ProductVariant[],
  fallbackPrice: Money,
  languageCode: LanguageCode,
): QuickAddOptionGroup[] {
  const t = (key: string) => translate(languageCode, key);
  if (!variants.length) return [];

  if (variants.length === 1) {
    return [
      {
        slug: 'default',
        name: t('quickAdd.group.spec'),
        options: [mapVariantOption(variants[0], fallbackPrice)],
      },
    ];
  }

  const attrSlugs = new Set<string>();
  for (const variant of variants) {
    for (const attr of variant.attributes ?? []) {
      attrSlugs.add(attr.attribute.slug);
    }
  }

  if (attrSlugs.size > 1) {
    return [...attrSlugs].map((slug) => {
      const sample = variants.find((v) =>
        v.attributes?.some((a) => a.attribute.slug === slug),
      );
      const attrName =
        sample?.attributes?.find((a) => a.attribute.slug === slug)?.attribute.name ??
        t('quickAdd.group.option');
      const valueMap = new Map<string, QuickAddOption>();
      for (const variant of variants) {
        const value =
          variant.attributes?.find((a) => a.attribute.slug === slug)?.values[0]
            ?.name ?? variant.name;
        if (!valueMap.has(value)) {
          const base = mapVariantOption(variant, fallbackPrice);
          valueMap.set(value, { ...base, id: `${variant.id}-${slug}`, label: value });
        }
      }
      return {
        slug,
        name: attrName,
        options: [...valueMap.values()],
      };
    });
  }

  const attrSlug = variants[0].attributes?.[0]?.attribute.slug;
  if (
    attrSlug &&
    variants.every((v) => v.attributes?.some((a) => a.attribute.slug === attrSlug))
  ) {
    const attrName =
      variants[0].attributes?.find((a) => a.attribute.slug === attrSlug)?.attribute
        .name ?? t('quickAdd.group.option');
    return [
      {
        slug: attrSlug,
        name: attrName,
        options: variants.map((variant) => {
          const value =
            variant.attributes?.find((a) => a.attribute.slug === attrSlug)?.values[0]
              ?.name ?? variant.name;
          const base = mapVariantOption(variant, fallbackPrice);
          return { ...base, label: value };
        }),
      },
    ];
  }

  return [
    {
      slug: 'variant',
      name: t('quickAdd.group.variant'),
      options: variants.map((v) => mapVariantOption(v, fallbackPrice)),
    },
  ];
}

function mockQuickAdd(product: ProductListItem, languageCode: LanguageCode): QuickAddProduct {
  const price = product.pricing?.priceRange?.start?.gross ?? {
    amount: 0,
    currency: 'USD',
  };
  const prior = product.pricing?.priceRangePrior?.start?.gross;
  const compareAtPrice =
    prior && prior.amount > price.amount ? prior : null;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    thumbnail: product.thumbnail?.url ?? null,
    price,
    compareAtPrice,
    soldLabel: formatSoldCount(getProductMetadata(product, 'soldCount'), languageCode) ?? undefined,
    deliveryTag: resolveDeliveryLabel(getProductDeliveryTag(product), languageCode) ?? undefined,
    optionGroups: buildMockOptionGroups(product, price, languageCode),
  };
}

function fromSaleorProduct(product: Product, languageCode: LanguageCode): QuickAddProduct {
  const price = product.pricing?.priceRange?.start?.gross ?? {
    amount: 0,
    currency: 'JPY',
  };
  const prior = product.pricing?.priceRangePrior?.start?.gross;
  const compareAtPrice =
    prior && prior.amount > price.amount ? prior : null;
  const variants = product.variants ?? [];
  const listItem = product as ProductListItem;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    thumbnail: product.thumbnail?.url ?? null,
    price,
    compareAtPrice,
    soldLabel: formatSoldCount(getProductMetadata(listItem, 'soldCount'), languageCode) ?? undefined,
    deliveryTag: resolveDeliveryLabel(getProductDeliveryTag(listItem), languageCode) ?? undefined,
    optionGroups: buildOptionGroups(variants, price, languageCode),
  };
}

/** 客户端用已有详情数据立刻组装弹框，避免再等 /quick-add 接口 */
export function buildQuickAddFromProduct(
  product: Product,
  languageCode: LanguageCode,
  sourceChannel?: string,
): QuickAddProduct {
  return {
    ...fromSaleorProduct(product, languageCode),
    ...(sourceChannel ? { sourceChannel } : {}),
  };
}

export async function fetchQuickAddProduct(
  slug: string,
  channel: string,
  languageCode: LanguageCode = 'en',
  opts?: { strict?: boolean },
): Promise<QuickAddProduct | null> {
  // strict：只查当前渠道、不用 mock，给购物车切渠道校验用，避免误当成可售
  const { product: raw, resolvedChannel } = opts?.strict
    ? {
        product: await fetchProductBySlug(slug, channel, languageCode),
        resolvedChannel: channel,
      }
    : await fetchProductBySlugAcrossChannels(slug, channel, languageCode);
  const saleorProduct = await enrichProductWithWarehouseStock(
    raw,
    resolvedChannel,
  );
  if (saleorProduct) {
    return {
      ...fromSaleorProduct(saleorProduct, languageCode),
      sourceChannel: resolvedChannel,
    };
  }

  if (!opts?.strict && isMockProductFallbackEnabled()) {
    const mock = MOCK_PRODUCTS.find((p) => p.slug === slug);
    if (mock) {
      return {
        ...mockQuickAdd(mock, languageCode),
        sourceChannel: channel,
      };
    }
  }

  return null;
}
