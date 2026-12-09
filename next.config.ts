import type { NextConfig } from 'next';
import { BRAND } from './src/config/brand';

const CHAT_ORIGIN = new URL(BRAND.services.chatwootBaseUrl).origin;
const CHAT_HOST = new URL(CHAT_ORIGIN).host;
const AUTH_ORIGIN = new URL(BRAND.services.logtoEndpoint).origin;

/** 开发环境每次启动换一次脚本文件名，避开浏览器里已经标成 immutable 的旧 chunk */
const devChunkRev = Date.now().toString(36);

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  compress: true,
  /**
   * Next 15.2+ 默认把 title/description 流式塞进 body，刷新时 Elements 的 head 里看不到，
   * 客户端跳转后才进 head。对所有 UA 改为阻塞式 metadata，保证 <title> 在 <head> 里。
   */
  htmlLimitedBots: /.*/,
  serverExternalPackages: ['graphql', 'graphql-request'],
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },
  experimental: {
    optimizePackageImports: ['@logto/react', '@logto/browser', '@logto/client'],
    /** 内联关键 CSS，砍掉部分渲染阻塞（需 critters） */
    optimizeCss: true,
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  transpilePackages: ['@24kvape/storefront-core'],
  /** 生产构建跳过 lint/tsc，避免小规格 VPS 卡在 “Linting and checking validity of types” */
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    qualities: [55, 60, 70, 75, 82, 85, 90, 95],
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === '1',
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560],
    imageSizes: [48, 64, 96, 128, 256, 384, 512, 640],
    remotePatterns: [
      { protocol: 'https', hostname: BRAND.domain },
      { protocol: 'https', hostname: `**.${BRAND.domain}` },
      { protocol: 'https', hostname: BRAND.mediaHost },
      ...(BRAND.publicHost !== BRAND.domain
        ? [
            { protocol: 'https' as const, hostname: BRAND.publicHost },
            { protocol: 'https' as const, hostname: `**.${BRAND.publicHost}` },
          ]
        : []),
    ],
  },
  /**
   * 本地开发用：品牌图等 rewrite。
   * 生产动态站：nginx 用 deploy/nginx.dynamic.conf 反代本进程；/graphql/ 同域反代 Saleor。
   * （旧静态方案见 deploy/nginx.static.conf + build:static，已不推荐。）
   */
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/brand/logo',
          has: [{ type: 'query', key: 'theme', value: 'nav' }],
          destination: '/_brand/logo-nav.svg',
        },
        { source: '/api/brand/logo', destination: '/_brand/logo-dark.svg' },
        {
          source: '/api/brand/logo-mark',
          has: [{ type: 'query', key: 'theme', value: 'nav' }],
          destination: '/_brand/mark-nav.svg',
        },
        { source: '/api/brand/logo-mark', destination: '/_brand/mark-dark.svg' },
        { source: '/api/brand/login-poster', destination: '/branding/login-poster.png' },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    // 开发环境的 chunk 路径不带内容哈希。标成 immutable 后，浏览器会一直用旧脚本，
    // 出现 bannerImageProps is not a function、水合对不上这类错误。只在正式构建加长缓存。
    if (process.env.NODE_ENV !== 'production') return [];

    // Lighthouse「信任与安全」：标准安全头（不含 Trusted Types，会打断 Next/GA/Chatwoot）
    const securityHeaders = [
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains; preload',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Cross-Origin-Opener-Policy',
        // allow-popups：兼容 Logto / 支付弹窗，比 same-origin 更稳
        value: 'same-origin-allow-popups',
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
      },
      {
        key: 'Content-Security-Policy',
        value: [
          "default-src 'self'",
          // Next 水合 + GA / Cloudflare / Chatwoot；暂保留 unsafe-inline/eval
          `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com ${CHAT_ORIGIN}`,
          `style-src 'self' 'unsafe-inline' ${CHAT_ORIGIN}`,
          "img-src 'self' data: blob: https:",
          `font-src 'self' data: ${CHAT_ORIGIN}`,
          // *.站点域 = 商店同域服务；lynkhex = Logto / Chatwoot / 评论等平台域
          `connect-src 'self' https://*.${BRAND.domain} https://*.lynkhex.com https://a.lynkadmin.com https://b.lynkadmin.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://static.cloudflareinsights.com ${CHAT_ORIGIN} wss://${CHAT_HOST}`,
          `frame-src 'self' ${CHAT_ORIGIN} ${AUTH_ORIGIN} https://js.stripe.com https://hooks.stripe.com https://www.paypal.com https://www.sandbox.paypal.com`,
          "worker-src 'self' blob:",
          "media-src 'self' https: blob:",
          "object-src 'none'",
          "base-uri 'self'",
          `form-action 'self' ${AUTH_ORIGIN} https://www.paypal.com https://www.sandbox.paypal.com`,
          "frame-ancestors 'none'",
          'upgrade-insecure-requests',
        ].join('; '),
      },
    ];

    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:path(.*\\.(?:ico|png|jpg|jpeg|gif|webp|avif|svg|woff2))',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,
    pagesBufferLength: 4,
  },
  webpack(config, { dev, isServer }) {
    if (dev && !isServer) {
      for (const key of ['filename', 'chunkFilename'] as const) {
        const value = config.output?.[key];
        if (typeof value === 'string') {
          config.output[key] = value.replace('[name]', `[name].${devChunkRev}`);
        }
      }
    }
    return config;
  },
};

export default nextConfig;
