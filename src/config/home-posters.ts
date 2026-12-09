/**
 * 聚合站首页海报位（默认站 / 无地域前缀）。
 *
 * 6 个入口：商品品牌 / 默认 Store / Wholesale / Stores。
 * 图片在 public/home/posters/，规格 1200 × 600（2:1）。
 */

export type HomePoster = {
  id: string;
  enabled: boolean;
  image?: string;
  label: string;
  kicker?: string;
  href?: string;
  external?: boolean;
};

export const HOME_POSTER_COUNT = 6;

export const HOME_POSTERS: HomePoster[] = [
  {
    id: 'bang',
    enabled: true,
    image: '/home/posters/bang.svg',
    label: 'Bang',
    kicker: 'Shop Bang',
    href: '/brand/bang',
  },
  {
    id: 'airmez',
    enabled: true,
    image: '/home/posters/airmez.svg',
    label: 'Airmez',
    kicker: 'Shop Airmez',
    href: '/brand/airmez',
  },
  {
    id: 'qq-bang',
    enabled: true,
    image: '/home/posters/qq-bang.svg',
    label: 'QQ Bang',
    kicker: 'Shop QQ Bang',
    href: '/brand/qq-bang',
  },
  {
    id: 'store',
    enabled: true,
    image: '/home/posters/store.svg',
    label: '24K Store',
    kicker: 'Shop all',
    href: '/shop',
  },
  {
    id: 'wholesale',
    enabled: true,
    image: '/home/posters/wholesale.svg',
    label: 'Wholesale',
    kicker: 'Partner with us',
    href: '/wholesale',
  },
  {
    id: 'stores',
    enabled: true,
    image: '/home/posters/stores.svg',
    label: 'Stores',
    kicker: 'Choose your market',
    href: '/stores',
  },
];
