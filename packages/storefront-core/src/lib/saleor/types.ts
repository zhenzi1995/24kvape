export interface Money {
  amount: number;
  currency: string;
}

export interface ProductThumbnail {
  url: string;
  alt?: string | null;
}

export interface ProductPricing {
  priceRange?: {
    start?: {
      gross?: Money | null;
    } | null;
  } | null;
  priceRangeUndiscounted?: {
    start?: {
      gross?: Money | null;
    } | null;
  } | null;
  /** Saleor priorPrice 聚合：划线展示用 */
  priceRangePrior?: {
    start?: {
      gross?: Money | null;
    } | null;
  } | null;
  onSale?: boolean;
}

export interface ProductAttributeValue {
  name?: string | null;
  plainText?: string | null;
  /** EditorJS JSON string（RICH_TEXT 属性） */
  richText?: string | null;
  slug?: string | null;
  translation?: {
    name?: string | null;
    plainText?: string | null;
    richText?: string | null;
  } | null;
}

export interface ProductAttribute {
  attribute: {
    slug: string;
    name?: string | null;
    translation?: { name?: string | null } | null;
  };
  values: ProductAttributeValue[];
}

export interface ProductMetadataItem {
  key: string;
  value: string;
}

export interface ProductCategory {
  name: string;
  slug: string;
  parent?: { name: string; slug: string } | null;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku?: string | null;
  /** 渠道语言下的变体名，合并 JA / JA_JP 时用 */
  translation?: { name?: string | null } | null;
  quantityAvailable?: number | null;
  /** 渠道绑定仓可用（quantity-allocated），关追踪后用于缺货提示 */
  warehouseQuantityFree?: number | null;
  media?: Array<{ url: string; alt?: string | null; type: string }>;
  pricing?: {
    price?: { gross?: Money | null } | null;
  } | null;
  attributes?: ProductAttribute[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  /** Saleor 产品 / 翻译 SEO（Dashboard → Translations → Search Engine Title） */
  seoTitle?: string | null;
  seoDescription?: string | null;
  thumbnail?: ProductThumbnail | null;
  pricing?: ProductPricing | null;
  category?: ProductCategory | null;
  metadata?: ProductMetadataItem[];
  attributes?: ProductAttribute[];
  media?: Array<{ url: string; alt?: string | null; type: string }>;
  variants?: ProductVariant[];
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  thumbnail?: ProductThumbnail | null;
  pricing?: ProductPricing | null;
  category?: ProductCategory | null;
  metadata?: ProductMetadataItem[];
  attributes?: ProductAttribute[];
  variants?: Array<
    Pick<
      ProductVariant,
      'id' | 'name' | 'quantityAvailable' | 'warehouseQuantityFree' | 'pricing'
    >
  >;
}
