/**
 * 品牌与站点身份 —— 开新站时只需要改这个文件（再换 public/ 下的 logo / 图标文件）。
 *
 * 前台代码里不要再写死品牌名、域名、联系方式、存储 key：
 *   - 文案里用占位符 `{brand}` / `{brandDomain}`，数据文件在导出处用 brandify() 一次性替换；
 *   - 代码里用 BRAND.xxx / brandKey()。
 * 服务地址（Saleor / Logto / 聊天 / 插件）有环境变量可以覆盖，这里只给默认值。
 */

const DOMAIN = '24kvape.com';
const SLUG = '24kvape';
const env = (value: string | undefined) => value?.trim() || undefined;

/** 对外公开主机：优先 NEXT_PUBLIC_SITE_URL；站群独立域由此推导 media.{host} */
function resolvePublicHost(fallback: string): string {
  const fromEnv = env(process.env.NEXT_PUBLIC_SITE_URL);
  if (fromEnv) {
    try {
      return new URL(fromEnv).hostname.toLowerCase();
    } catch {
      /* ignore */
    }
  }
  return fallback.toLowerCase();
}

const PUBLIC_HOST = resolvePublicHost(DOMAIN);
export const BRAND = {
  /** 对外展示的品牌名（标题、结构化数据、Logo 的 alt） */
  name: '24kvape',
  /** 搜索引擎 / 结构化数据里的别名 */
  alternateNames: ['24K Vape', '24KVAPE', '24kvape Store'],
  /** 小写标识：本地存储 key、cookie、请求头、CSS 前缀都用它 */
  slug: SLUG,
  /** Saleor / 插件等共享后端域（不带协议） */
  domain: DOMAIN,
  /** 前台公开主机（站群独立域）；默认与 domain 相同 */
  publicHost: PUBLIC_HOST,
  /**
   * 商品图 COS/CDN 主机。默认 media.{publicHost}。
   * 同一 Saleor 后端可只配一个 AWS_MEDIA_CUSTOM_DOMAIN；前台会把 GraphQL 返回的媒体 URL 改写到本字段。
   * 覆盖：NEXT_PUBLIC_MEDIA_HOST=media.abc.com
   */
  mediaHost: (env(process.env.NEXT_PUBLIC_MEDIA_HOST) ?? `media.${PUBLIC_HOST}`).toLowerCase(),
  /** 站点根地址；SEO 的 canonical / sitemap / JSON-LD 都从这里来 */
  siteUrl: (env(process.env.NEXT_PUBLIC_SITE_URL) ?? `https://${PUBLIC_HOST}`).replace(/\/$/, ''),

  /** Logo / 图标：文件在 public/_brand/；导航栏已内联 SVG，下列路径给 SEO/登录等用 */
  logo: {
    /** 结构化数据与分享图使用的主 Logo（保持 /api 地址兼容旧缓存） */
    main: '/api/brand/logo',
    /** 静态直出，长缓存；导航栏优先内联不走网络 */
    nav: '/_brand/logo-nav.svg?v=9',
    navMark: '/_brand/mark-nav.svg?v=9',
  },

  /** 客服 / 社交入口；都可被 NEXT_PUBLIC_* 环境变量覆盖，留空则不显示 */
  contact: {
    email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ?? 'support@24kvape.com',
    whatsapp:
      env(process.env.NEXT_PUBLIC_WHATSAPP_URL) ?? 'https://wa.me/8618300006694?text=Hi%2024kvape',
    telegram: env(process.env.NEXT_PUBLIC_TELEGRAM_URL) ?? 'https://t.me/24kvape',
    x: env(process.env.NEXT_PUBLIC_X_URL) ?? 'https://x.com/24kvape',
    facebook: env(process.env.NEXT_PUBLIC_FACEBOOK_URL) ?? 'https://www.facebook.com/24kvape/',
    messenger: env(process.env.NEXT_PUBLIC_MESSENGER_URL) ?? 'https://m.me/24kvape/',
    instagram: env(process.env.NEXT_PUBLIC_INSTAGRAM_URL) ?? 'https://www.instagram.com/24kvape/',
    line: env(process.env.NEXT_PUBLIC_LINE_URL) ?? '',
  },

  /** 前台直接调用的后端地址与公开标识（都不是密钥） */
  services: {
    saleorApi: env(process.env.NEXT_PUBLIC_SALEOR_API_URL) ?? `https://${DOMAIN}/graphql/`,
    /** 登录 / 客服跑在 lynkhex 平台域，可用环境变量覆盖 */
    logtoEndpoint: env(process.env.NEXT_PUBLIC_LOGTO_ENDPOINT) ?? 'https://auth.lynkhex.com/',
    logtoAppId: env(process.env.NEXT_PUBLIC_LOGTO_APP_ID) ?? 'bxppgfiek3jsjtmadbj5k',
    chatwootBaseUrl: env(process.env.NEXT_PUBLIC_CHATWOOT_BASE_URL) ?? 'https://desk.lynkhex.com',
    chatwootToken:
      env(process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN) ?? 'PMzCnFpTTa4CJLQ8tJRNhs4j',
    /** Stock 插件（库存 / 包邮 / 运营配置）；默认主站子路径 /plugin，可用环境变量覆盖 */
    stockApp: (env(process.env.STOCK_APP_URL) ?? env(process.env.NEXT_PUBLIC_STOCK_APP_URL) ?? 'https://a.lynkadmin.com/plugin').replace(/\/$/, ''),
    /** 支付应用（货到付款 / 银行转账）；默认主站子路径 /payment */
    codApp: (env(process.env.COD_APP_URL) ?? env(process.env.NEXT_PUBLIC_COD_APP_URL) ?? 'https://a.lynkadmin.com/plugin').replace(/\/$/, ''),
    /**
     * Saleor 里支付应用的 appIdentifier。
     * 任何 `*.payment.cod` 的 id 也会被 cod-gateway 的通用前缀识别，无需再列旧品牌 id。
     */
    paymentAppIds: [
      'saleor.plugin',
      'saleor.payments',
      'saleor-payments',
      `com.${SLUG}.payment.cod`,
      `${SLUG}.payment.cod`,
    ],
  },
} as const;

/** 站点自己的域名（含子域名）？用于判断图片 / 链接是不是自家资源 */
export function isBrandHost(host: string): boolean {
  const h = host.toLowerCase();
  return (
    h === BRAND.domain ||
    h.endsWith(`.${BRAND.domain}`) ||
    h === BRAND.publicHost ||
    h.endsWith(`.${BRAND.publicHost}`) ||
    h === BRAND.mediaHost
  );
}

/** 本地存储 / cookie / 请求头的 key：统一带品牌前缀，如 brandKey('cart') → 24kvape-cart */
export function brandKey(name: string, sep: '-' | '_' = '-'): string {
  return `${BRAND.slug}${sep}${name}`;
}

const TOKENS: Record<string, string> = {
  '{brand}': BRAND.name,
  '{brandDomain}': BRAND.domain,
};

/** 把数据里的 {brand} / {brandDomain} 占位符替换成真实品牌（递归处理字符串、数组、对象） */
export function brandify<T>(value: T): T {
  if (typeof value === 'string') {
    let out: string = value;
    for (const [token, real] of Object.entries(TOKENS)) {
      if (out.includes(token)) out = out.split(token).join(real);
    }
    return out as T;
  }
  if (Array.isArray(value)) return value.map(brandify) as T;
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) result[k] = brandify(v);
    return result as T;
  }
  return value;
}
