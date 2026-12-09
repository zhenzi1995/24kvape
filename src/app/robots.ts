import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo/constants';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        // /api/brand/ 是 Organization logo 与默认 OG 图，必须可抓取（更具体的 Allow 优先于 /api/）
        allow: ['/', '/api/brand/'],
        disallow: [
          '/api/',
          // 注意：不要屏蔽 /thumbnail/ 与 /media/，商品结构化数据里的图片要让 Google 能抓取
          '/search',
          '/*/search',
          // 默认市场没有前缀，/*/xxx 匹配不到，要单独写
          '/cart',
          '/checkout',
          '/*/cart',
          '/*/checkout',
          '/*/user',
          '/*/user/',
        ],
      },
    ],
    // 不要写 host：Google 会忽略 Host 指令并在 GSC 报警告
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
