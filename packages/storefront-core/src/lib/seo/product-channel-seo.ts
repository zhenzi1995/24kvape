import type { Product } from '@/lib/saleor/types';
import { getChannelSlugFromMarketSegment } from '@/config/store.config';
import { BRAND } from '@/config/brand';

/** 新数据写 24kvape.seo；保留旧 key 读取，改名前的商品 SEO 不会丢 */
const PRODUCT_SEO_METADATA_KEYS = [`${BRAND.slug}.seo`, 'lynkvape.seo'] as const;
const DEFAULT_SEO_SITE = BRAND.slug;

type ChannelTdk = {
  title?: string;
  description?: string;
  keywords?: string;
  briefDescription?: string;
  detailedDescription?: string;
};

/**
 * 读产品 metadata `24kvape.seo`（兼容旧 `lynkvape.seo`）里当前渠道的 TDK（与 SEO 插件写入结构一致）
 */
export function readChannelSeoFromProduct(
  product: Product,
  marketOrChannel: string,
): ChannelTdk {
  const channelSlug = marketOrChannel.includes('-market')
    ? marketOrChannel
    : getChannelSlugFromMarketSegment(marketOrChannel);
  const raw = PRODUCT_SEO_METADATA_KEYS
    .map((key) => product.metadata?.find((m) => m.key === key)?.value)
    .find((value) => value?.trim());
  if (!raw?.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as {
      bySite?: Record<
        string,
        { byChannel?: Record<string, ChannelTdk> }
      >;
    };
    const site =
      parsed.bySite?.[DEFAULT_SEO_SITE] ??
      Object.values(parsed.bySite ?? {})[0];
    return site?.byChannel?.[channelSlug] ?? {};
  } catch {
    return {};
  }
}
