import { normalizeChannelSlug } from '@/config/store.config';

/** 已确认当前渠道货架上没有该商品（切渠道校验失败后写入） */
export const CART_UNAVAILABLE_CHANNEL = '__unavailable__';

/** 购物车行所属渠道是否与当前 URL 渠道一致（无 sourceChannel 视为当前渠道，兼容旧数据） */
export function isCartItemOnChannel(
  item: { sourceChannel?: string | null },
  channelSlug: string,
): boolean {
  const source = item.sourceChannel?.trim();
  if (!source) return true;
  if (source === CART_UNAVAILABLE_CHANNEL) return false;
  return normalizeChannelSlug(source) === normalizeChannelSlug(channelSlug);
}

/** 当前渠道不可售时保留原渠道标记；原本就没有/就是当前渠则打不可售标记 */
export function markCartItemUnavailableOnChannel(
  item: { sourceChannel?: string | null },
  channelSlug: string,
): string {
  const source = item.sourceChannel?.trim();
  if (
    source &&
    source !== CART_UNAVAILABLE_CHANNEL &&
    normalizeChannelSlug(source) !== normalizeChannelSlug(channelSlug)
  ) {
    return source;
  }
  return CART_UNAVAILABLE_CHANNEL;
}
