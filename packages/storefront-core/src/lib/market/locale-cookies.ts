import { brandKey } from '@/config/brand';
export const LOCALE_COOKIE = {
  /** @deprecated 渠道只走 URL，不再读写此 cookie */
  channel: brandKey('channel'),
  /** @deprecated 国家随 URL 渠道，不再读写此 cookie */
  country: brandKey('country'),
  lang: brandKey('lang'),
} as const;
