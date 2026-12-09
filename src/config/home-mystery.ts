/** 全球站首页 banner：背景图 + HTML 文案（可 i18n）
 *  copyInImage: true 时图内已有文案/按钮，不再叠 HTML 文案层
 */
export const HOME_MYSTERY_BANNERS = [
  {
    id: 'arrivals',
    href: '/shop',
    theme: 'international' as const,
    image: '/home/home-banner-1-v34.png',
    mobileImage: '/home/home-banner-1-v34.png',
    copyInImage: true,
    titleKey: 'home.mysteryBanner1Title' as const,
    subKey: 'home.mysteryBanner1Sub' as const,
    ctaKey: 'home.mysteryBanner1Cta' as const,
    altKey: 'home.mysteryBanner1Alt' as const,
  },
  {
    id: 'deals',
    href: '/shop',
    theme: 'campaign' as const,
    image: '/home/home-banner-2-v33.png',
    mobileImage: '/home/home-banner-2-v33.png',
    copyInImage: true,
    titleKey: 'home.mysteryBanner2Title' as const,
    subKey: 'home.mysteryBanner2Sub' as const,
    ctaKey: 'home.mysteryBanner2Cta' as const,
    altKey: 'home.mysteryBanner2Alt' as const,
  },
  {
    id: 'ice-cold',
    href: '/shop',
    theme: 'campaign' as const,
    image: '/home/home-banner-3-v33.png',
    mobileImage: '/home/home-banner-3-v33.png',
    copyInImage: true,
    titleKey: 'home.mysteryBanner3Title' as const,
    subKey: 'home.mysteryBanner3Sub' as const,
    ctaKey: 'home.mysteryBanner3Cta' as const,
    altKey: 'home.mysteryBanner3Alt' as const,
  },
  {
    id: 'juice',
    href: '/shop',
    theme: 'campaign' as const,
    image: '/home/home-banner-4-v33.png',
    mobileImage: '/home/home-banner-4-v33.png',
    copyInImage: true,
    titleKey: 'home.mysteryBanner4Title' as const,
    subKey: 'home.mysteryBanner4Sub' as const,
    ctaKey: 'home.mysteryBanner4Cta' as const,
    altKey: 'home.mysteryBanner4Alt' as const,
  },
  {
    id: 'ice-sale',
    href: '/shop',
    theme: 'campaign' as const,
    image: '/home/home-banner-5-v33.png',
    mobileImage: '/home/home-banner-5-v33.png',
    copyInImage: true,
    titleKey: 'home.mysteryBanner5Title' as const,
    subKey: 'home.mysteryBanner5Sub' as const,
    ctaKey: 'home.mysteryBanner5Cta' as const,
    altKey: 'home.mysteryBanner5Alt' as const,
  },
] as const;

export type HomeMysteryBanner = (typeof HOME_MYSTERY_BANNERS)[number];

/** 国家渠道盲盒系列（礼盒插画四色） */
export const HOME_MYSTERY_BOX_SERIES = [
  { id: 'gold', tone: 'gold' as const, nameKey: 'home.mysteryBoxGold' as const },
  { id: 'rose', tone: 'rose' as const, nameKey: 'home.mysteryBoxRose' as const },
  { id: 'mint', tone: 'mint' as const, nameKey: 'home.mysteryBoxMint' as const },
  { id: 'violet', tone: 'violet' as const, nameKey: 'home.mysteryBoxViolet' as const },
] as const;

/** 盲盒包装图（3D 礼盒四色，与参考图同款） */
export const HOME_MYSTERY_BOX_IMAGES = [
  '/home/mystery-box-1.jpg',
  '/home/mystery-box-2.jpg',
  '/home/mystery-box-3.jpg',
  '/home/mystery-box-4.jpg',
] as const;
