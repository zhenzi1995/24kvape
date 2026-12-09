/**
 * 站内品牌注册表（/brand 层数据源）
 * 对应 Saleor 里的品牌类目：/categories/bang、/categories/qq-bang、/categories/airmez
 * SEO 文档：品牌列表页 /brand + 品牌详情页 /brand/qq-bang 承载品牌词与产品词
 */
export interface SiteBrand {
  /** URL 段：/brand/<slug> */
  slug: string;
  name: string;
  /** Saleor 类目 slug（产品归属） */
  categorySlug: string;
  /** 品牌描述（i18n key） */
  descKey: string;
  /** 搜索兜底词（类目缺失时用） */
  query: string;
  /** 卡片首字母图标底色 */
  accent: string;
}

export const SITE_BRANDS: SiteBrand[] = [
  {
    slug: 'bang',
    name: 'Bang',
    categorySlug: 'bang',
    descKey: 'brand.bangIntro',
    query: 'Bang',
    accent: '#c62828',
  },
  {
    slug: 'airmez',
    name: 'Airmez',
    categorySlug: 'airmez',
    descKey: 'brand.airmezIntro',
    query: 'Airmez',
    accent: '#283593',
  },
  {
    slug: 'qq-bang',
    name: 'QQ Bang',
    categorySlug: 'qq-bang',
    descKey: 'brand.qqIntro',
    query: 'QQ Bang',
    accent: '#00838f',
  },
];

export function findBrandBySlug(slug: string): SiteBrand | undefined {
  return SITE_BRANDS.find((b) => b.slug === slug);
}
