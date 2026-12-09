import type { Metadata } from 'next';
import { AppProviders } from '@/components/providers/AppProviders';
import { getServerLanguageCode, getServerMarketSegment } from '@/lib/market/server-locale';
import { resolveUiLanguage } from '@/i18n/resolve-ui-language';
import { GoogleAnalyticsFromOps } from '@/components/analytics/GoogleAnalytics';
import { googleSiteVerification } from '@/lib/google-site';
import { buildPageMetadata } from '@/lib/seo';
import { MARKET_SEO, resolveSeoMarket, SITE_NAME } from '@/lib/seo/constants';
import '@/styles/common.css';
import '@/styles/brand.css';
import { BRAND } from '@/config/brand';

export async function generateMetadata(): Promise<Metadata> {
  const market = await getServerMarketSegment();
  const copy = MARKET_SEO[resolveSeoMarket(market)];
  const meta = await buildPageMetadata({
    title: copy.title,
    description: copy.description,
    keywords: copy.keywords,
  });
  const siteVerification = googleSiteVerification();
  return {
    ...meta,
    // 显式再写一遍，避免个别合并场景丢 description（Lighthouse SEO）
    description: copy.description,
    title: {
      default: copy.title,
      template: copy.titleTemplate,
    },
    icons: {
      icon: [
        { url: '/favicon.svg?v=9', type: 'image/svg+xml' },
        { url: '/favicon-32.png?v=9', type: 'image/png', sizes: '32x32' },
        { url: '/favicon.ico?v=9', sizes: 'any' },
      ],
      apple: [{ url: '/apple-touch-icon.png?v=9', type: 'image/png', sizes: '180x180' }],
      shortcut: '/favicon-32.png?v=9',
    },
    manifest: undefined,
    formatDetection: {
      telephone: false,
      email: false,
      address: false,
    },
    ...(siteVerification
      ? { verification: { google: siteVerification } }
      : {}),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [lang, market] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const htmlLang = resolveUiLanguage(lang);
  const copy = MARKET_SEO[resolveSeoMarket(market)];

  return (
    <html lang={htmlLang}>
      <head>
        {/* 图片请求不带 CORS，preconnect 不要加 crossorigin，否则 PSI 会报「未使用」 */}
        <link rel="preconnect" href={`https://${BRAND.mediaHost}`} />
        <link rel="dns-prefetch" href={`https://${BRAND.mediaHost}`} />
        <meta name="theme-color" content="#12100e" />
        <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
      </head>
      <body>
        <GoogleAnalyticsFromOps />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
