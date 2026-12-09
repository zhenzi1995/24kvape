import type { ResolvedHomeBanner } from '@/lib/catalog/home-banners';
import { HOME_MYSTERY_BANNERS } from '@/config/home-mystery';

/** 母版皮肤默认 Banner（core 不依赖本文件；由皮肤传入 resolveHomeBanners） */
export const HOME_BANNER_FALLBACK: ResolvedHomeBanner[] = HOME_MYSTERY_BANNERS.map(
  (b) => ({
    id: b.id,
    href: b.href,
    desktopImage: b.image,
    mobileImage: b.mobileImage,
    copyInImage: b.copyInImage,
    theme: b.theme,
    titleKey: b.titleKey,
    subKey: b.subKey,
    ctaKey: b.ctaKey,
    altKey: b.altKey,
  }),
);
