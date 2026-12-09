import type { StorefrontOpsSettings } from '@/lib/storefront-ops';
import { BRAND } from '@/config/brand';

export type ResolvedHomeBanner = {
  id: string;
  href: string;
  desktopImage: string;
  mobileImage: string;
  copyInImage: boolean;
  theme: 'international' | 'campaign';
  alt?: string;
  titleKey?: string;
  subKey?: string;
  ctaKey?: string;
  altKey?: string;
};

/**
 * 解析首页 Banner。
 * - 有运营配置 → 用后台图
 * - 否则用皮肤传入的 `fallback`（各站自己的默认图，不塞进 core）
 */
export function resolveHomeBanners(
  ops: StorefrontOpsSettings,
  fallback: ResolvedHomeBanner[] = [],
): ResolvedHomeBanner[] {
  const configured = (ops.banners ?? []).filter((b) => b.desktopUrl?.trim());
  if (configured.length === 0) return fallback;

  return configured.map((b, i) => {
    const desktop = b.desktopUrl.trim();
    const mobile = b.mobileUrl.trim() || desktop;
    return {
      id: `ops-${i}`,
      href: b.href.trim() || '/shop',
      desktopImage: desktop,
      mobileImage: mobile,
      copyInImage: true,
      theme: (i === 0 ? 'international' : 'campaign') as 'international' | 'campaign',
      alt: b.alt.trim() || BRAND.name,
    };
  });
}
