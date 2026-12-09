import { setRuntimeEnabledLocalMarkets } from '@/config/local-markets-runtime';
import { setRuntimeOrderMin } from '@/lib/cart/quantity';
import { STOCK_APP_URL } from '@/lib/config';
import { fetchStockReadonly } from '@/lib/stock-public';
import type { ContactMethod } from '@/lib/contact-methods';

export type SearchDiscoverItem = {
  keyword: string;
  hot?: boolean;
  imageUrl?: string;
};

export type PromoBarSettings = {
  enabled: boolean;
  label: string;
  minDays: number;
  maxDays: number;
};

export type ExploreHeadSettings = {
  badge: string;
  top: string;
};

/** 首页 Banner：PC / 移动两套图，URL 指向已上传的静态或 CDN 资源 */
export type HomeBannerSlide = {
  desktopUrl: string;
  mobileUrl: string;
  href: string;
  alt: string;
};

export type FakeDealProduct = {
  id: string;
  name: string;
  slug: string;
};

export type FakeDealCategory = {
  id: string;
  name: string;
  slug: string;
};

export type FakeDealCycle = 'hours' | '3d' | '7d';

export type FakeDealCampaign = {
  id: string;
  enabled: boolean;
  channelSlug: string;
  products: FakeDealProduct[];
  categories?: FakeDealCategory[];
  allProducts: boolean;
  discountPercent: number;
  startsAt?: number;
  endsAt?: number;
  repeat?: boolean;
  cycle: FakeDealCycle;
  hours: number;
  label: string;
};

export type SoldSettings = {
  mode: 'off' | 'times';
  multiplier: number;
};

/** 顶栏导航一项（与 stock 插件 StorefrontOpsSettings.navMenu 对齐） */
export type NavMenuItem = {
  id: string;
  enabled: boolean;
  href: string;
  label: string;
  i18nKey: string;
  fallbackLabel: string;
  openInNewTab: boolean;
};

export type LocalMarketsSettings = {
  /** null = 插件未配置，前台用 markets.enabled.ts */
  enabledCodes: string[] | null;
};

export type StorefrontOpsSettings = {
  promo: PromoBarSettings;
  explore?: ExploreHeadSettings;
  searchDiscover: SearchDiscoverItem[];
  banners?: HomeBannerSlide[];
  deals?: FakeDealCampaign[];
  sold?: SoldSettings;
  navMenu?: NavMenuItem[];
  /** 空数组表示插件还没保存过，前台用默认联系方式 */
  contacts?: ContactMethod[];
  /** 插件里配置的 GA4 衡量 ID。有值时全站加载统计。 */
  googleAnalyticsId?: string;
  localMarkets?: LocalMarketsSettings;
  /** 整单起订件数（插件配置；缺省用代码默认 2 / 10） */
  orderMin?: { retail: number; wholesale: number };
};

export const DEFAULT_NAV_MENU: NavMenuItem[] = [
  {
    id: 'store',
    enabled: true,
    href: '/shop',
    label: '',
    i18nKey: 'nav.vapeStore',
    fallbackLabel: 'Vape Store',
    openInNewTab: false,
  },
  {
    id: 'brands',
    enabled: true,
    href: '/brand',
    label: '',
    i18nKey: 'nav.brands',
    fallbackLabel: 'Brands',
    openInNewTab: false,
  },
  {
    id: 'stores',
    enabled: true,
    href: '/stores',
    label: '',
    i18nKey: 'nav.stores',
    fallbackLabel: 'Stores',
    openInNewTab: false,
  },
  {
    id: 'wholesale',
    enabled: true,
    href: '/wholesale',
    label: '',
    i18nKey: 'nav.wholesale',
    fallbackLabel: 'Wholesale',
    openInNewTab: false,
  },
  {
    id: 'support',
    enabled: true,
    href: '/support',
    label: '',
    i18nKey: 'nav.supportPage',
    fallbackLabel: 'Support',
    openInNewTab: false,
  },
  {
    id: 'about',
    enabled: true,
    href: '/about',
    label: '',
    i18nKey: 'nav.aboutUs',
    fallbackLabel: 'About Us',
    openInNewTab: false,
  },
];

export const DEFAULT_OPS: StorefrontOpsSettings = {
  promo: { enabled: true, label: '', minDays: 1, maxDays: 3 },
  explore: { badge: 'HOT', top: '' },
  searchDiscover: [],
  banners: [],
  deals: [],
  sold: { mode: 'off', multiplier: 10 },
  navMenu: DEFAULT_NAV_MENU.map((item) => ({ ...item })),
  contacts: [],
  localMarkets: { enabledCodes: null },
};

let cache: { at: number; settings: StorefrontOpsSettings } | null = null;
let inflight: Promise<StorefrontOpsSettings> | null = null;
const CACHE_MS = 60_000;
/** Stock 扩展偶发变慢时，不能拖住首页渲染 */
const FETCH_TIMEOUT_MS = 2500;

function refreshOps(): Promise<StorefrontOpsSettings> {
  if (inflight) return inflight;
  inflight = (async () => {
    if (!STOCK_APP_URL) return DEFAULT_OPS;
    try {
      const res = await fetchStockReadonly(
        'storefront-config',
        {},
        { cache: 'no-store', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
      );
      if (!res?.ok) return cache?.settings ?? DEFAULT_OPS;
      const json = (await res.json()) as { settings?: StorefrontOpsSettings };
      const settings = json.settings ?? DEFAULT_OPS;
      applyLocalMarketsOverride(settings);
      cache = { at: Date.now(), settings };
      return settings;
    } catch {
      return cache?.settings ?? DEFAULT_OPS;
    }
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

function applyLocalMarketsOverride(settings: StorefrontOpsSettings): void {
  setRuntimeOrderMin(settings.orderMin);
  const codes = settings.localMarkets?.enabledCodes;
  setRuntimeEnabledLocalMarkets(codes === undefined ? null : codes);
}

/**
 * 静态构建时由 build-static.mjs 注入的快照（真实 Banner URL，避免首屏回退大 PNG）。
 * 仓库里占位是 {}；每次静态打包会覆盖 .static-build 里的副本。
 */
async function readBuildOpsSnapshot(): Promise<StorefrontOpsSettings | null> {
  if (process.env.NEXT_PUBLIC_STATIC_EXPORT !== '1' && process.env.STATIC_EXPORT !== '1') {
    return null;
  }
  try {
    const mod = await import('@/data/storefront-ops.build.json');
    const raw = (mod as { default?: unknown }).default ?? mod;
    const snap = raw as StorefrontOpsSettings;
    if (snap && typeof snap === 'object') return snap;
  } catch {
    /* 无快照则走网络 */
  }
  return null;
}

/**
 * 服务端：从 Stock 扩展拉取前台运营配置。
 * stale-while-revalidate：有旧值就立刻返回，过期后后台刷新，页面渲染不再等它。
 * 静态导出优先读构建快照，保证首页 Banner 进 HTML（LCP）。
 */
export async function fetchStorefrontOpsSettings(): Promise<StorefrontOpsSettings> {
  const snap = await readBuildOpsSnapshot();
  if (snap && (snap.banners?.length || snap.navMenu?.length)) {
    applyLocalMarketsOverride(snap);
    cache = { at: Date.now(), settings: { ...DEFAULT_OPS, ...snap } };
    return cache.settings;
  }
  if (cache) {
    if (Date.now() - cache.at >= CACHE_MS) void refreshOps();
    return cache.settings;
  }
  return refreshOps();
}
