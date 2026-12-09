'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import {
  DEFAULT_COUNTRY_CODE,
  DEFAULT_MARKET_SEGMENT,
  getChannel,
  getChannelSlugFromMarketSegment,
  getChannelPlaceholderCountry,
  getCountryOrDefault,
  getLanguage,
  getLanguagesForChannelAndCountry,
  isValidMarketSegment,
  marketSegmentFromChannelSlug,
  resolveLanguageForChannelAndCountry,
  type ChannelConfig,
  type ChannelSlug,
  type CountryConfig,
  type LanguageCode,
  type LanguageConfig,
} from '@/config/store.config';
import { isLocalMarketCodeEnabled } from '@/config/local-markets-runtime';
import { getRegion, type RegionOption } from '@/lib/locale';
import {
  getMarketFromPathname,
  replaceMarketInPath,
  stripMarketPrefix,
  localizePath,
} from '@/lib/market/market-path';
import {
  persistLanguageChange,
  persistRegionChange,
  persistLocale,
  readPersistedLanguage,
} from '@/lib/market/persist-locale';
import { MarketPathContext } from '@/hooks/MarketPathContext';
import { dismissMarketSuggestion } from '@/lib/market/market-suggestion';
import { brandKey } from '@/config/brand';

interface LocaleState {
  regionCode: string;
  languageCode: LanguageCode;
}

interface LocaleContextValue {
  region: RegionOption;
  country: CountryConfig;
  channel: ChannelConfig;
  channelSlug: ChannelSlug;
  language: LanguageConfig;
  availableLanguages: LanguageConfig[];
  regionCode: string;
  languageCode: LanguageCode;
  /** URL 渠道段：de | jp | default 等 */
  market: string;
  setLanguage: (code: LanguageCode) => void;
  setRegion: (code: string) => void;
  hydrated: boolean;
}

/** 用户切换渠道过程中，避免旧市场 URL 把地区改回去（需扛住 Strict Mode remount） */
const PENDING_REGION_KEY = brandKey('pending-region');

function readPendingRegion(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(PENDING_REGION_KEY);
  } catch {
    return null;
  }
}

function writePendingRegion(code: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (code) sessionStorage.setItem(PENDING_REGION_KEY, code);
    else sessionStorage.removeItem(PENDING_REGION_KEY);
  } catch {
    /* ignore */
  }
}

function regionFromChannel(channelSlug: ChannelSlug): string {
  return (
    getChannelPlaceholderCountry(channelSlug)?.code ?? DEFAULT_COUNTRY_CODE
  );
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLanguage,
}: {
  children: React.ReactNode;
  /** 服务端按 cookie + 渠道解析，避免 /pl 等页 SSR 英文、客户端波兰语导致水合失败 */
  initialLanguage?: LanguageCode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const marketFromContext = useContext(MarketPathContext);
  const marketFromParams =
    typeof params?.market === 'string' ? params.market.toLowerCase() : null;
  const marketFromPath = getMarketFromPathname(pathname ?? '/');
  const market = useMemo(() => {
    const raw =
      (marketFromContext && isValidMarketSegment(marketFromContext)
        ? marketFromContext
        : null) ??
      (marketFromParams && isValidMarketSegment(marketFromParams)
        ? marketFromParams
        : null) ??
      marketFromPath ??
      DEFAULT_MARKET_SEGMENT;
    return raw.toLowerCase();
  }, [marketFromContext, marketFromParams, marketFromPath]);

  const urlChannelSlug = useMemo(
    () => getChannelSlugFromMarketSegment(market),
    [market],
  );

  const [state, setState] = useState<LocaleState>(() => {
    const regionCode = regionFromChannel(urlChannelSlug);
    const preferred =
      initialLanguage ?? getCountryOrDefault(regionCode).defaultLanguage;
    return {
      regionCode,
      languageCode: resolveLanguageForChannelAndCountry(
        urlChannelSlug,
        regionCode,
        preferred,
      ),
    };
  });
  const [hydrated, setHydrated] = useState(false);
  const prevChannelRef = useRef<ChannelSlug | null>(null);
  const prevLanguageRef = useRef<LanguageCode | null>(null);

  const country = useMemo(
    () => getCountryOrDefault(state.regionCode),
    [state.regionCode],
  );
  const channel = useMemo(
    () => getChannel(urlChannelSlug),
    [urlChannelSlug],
  );
  /** 语言列表跟所选国家渠道走（本土语+英），不跟可能尚未跳转完的 URL */
  const availableLanguages = useMemo(
    () =>
      getLanguagesForChannelAndCountry(country.channelSlug, state.regionCode),
    [country.channelSlug, state.regionCode],
  );
  const pendingNavRef = useRef<string | null>(null);

  // 渠道只认 URL：URL 渠道变化时同步地区；有 pending 时以用户选择为准
  useEffect(() => {
    if (!hydrated) return;

    const pending = readPendingRegion();
    if (pending) {
      const pendingCountry = getCountryOrDefault(pending);
      // 目标本地站已关闭：清 pending，避免与服务端 redirect('/') 互相硬跳死循环
      if (
        pendingCountry.code !== 'GLOBAL' &&
        !isLocalMarketCodeEnabled(pendingCountry.code)
      ) {
        writePendingRegion(null);
        pendingNavRef.current = null;
        if (urlChannelSlug !== 'hub-market') {
          window.location.replace('/');
        }
        return;
      }
      if (pendingCountry.channelSlug === urlChannelSlug) {
        writePendingRegion(null);
        pendingNavRef.current = null;
        if (state.regionCode !== pendingCountry.code) {
          setState(
            persistLocale(
              pendingCountry.code,
              resolveLanguageForChannelAndCountry(
                pendingCountry.channelSlug,
                pendingCountry.code,
                state.languageCode,
              ),
            ),
          );
        }
        return;
      }
      // URL 尚未切到目标渠道：硬跳一次，避免软导航卡住
      const nextMarket = marketSegmentFromChannelSlug(pendingCountry.channelSlug);
      if (nextMarket !== market) {
        const inner = stripMarketPrefix(pathname ?? '/');
        const targetPath =
          inner.startsWith('/products/')
            ? localizePath('/', nextMarket)
            : replaceMarketInPath(pathname ?? '/', nextMarket);
        if (pendingNavRef.current !== pending) {
          pendingNavRef.current = pending;
          window.location.assign(targetPath);
        }
      }
      return;
    }

    pendingNavRef.current = null;

    const active = getCountryOrDefault(state.regionCode);
    if (active.channelSlug === urlChannelSlug) return;

    const placeholder = getChannelPlaceholderCountry(urlChannelSlug);
    if (!placeholder || placeholder.code === state.regionCode) return;

    setState(
      persistLocale(
        placeholder.code,
        resolveLanguageForChannelAndCountry(
          urlChannelSlug,
          placeholder.code,
          state.languageCode,
        ),
      ),
    );
  }, [
    hydrated,
    urlChannelSlug,
    market,
    pathname,
    router,
    state.regionCode,
    state.languageCode,
  ]);

  // hydrate：地区来自 URL 渠道；仅恢复语言缓存
  useEffect(() => {
    const pending = readPendingRegion();
    const pendingCountry = pending ? getCountryOrDefault(pending) : null;
    const regionCode = pendingCountry?.code ?? regionFromChannel(urlChannelSlug);
    const langChannel = pendingCountry?.channelSlug ?? urlChannelSlug;
    const storedLang = readPersistedLanguage();
    const languageCode = resolveLanguageForChannelAndCountry(
      langChannel,
      regionCode,
      storedLang ?? getCountryOrDefault(regionCode).defaultLanguage,
    );
    setState(persistLocale(regionCode, languageCode));
    setHydrated(true);
    // 仅首屏 hydrate；渠道后续由 URL effect 同步
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const resolvedLang = resolveLanguageForChannelAndCountry(
      country.channelSlug,
      state.regionCode,
      state.languageCode,
    );
    if (resolvedLang !== state.languageCode) {
      setState((prev) => persistLanguageChange(prev.regionCode, resolvedLang));
      return;
    }

    document.documentElement.lang = state.languageCode;
    persistLocale(state.regionCode, state.languageCode);

    const channelChanged =
      prevChannelRef.current != null &&
      prevChannelRef.current !== urlChannelSlug;
    const languageChanged =
      prevLanguageRef.current != null &&
      prevLanguageRef.current !== state.languageCode;
    prevChannelRef.current = urlChannelSlug;
    prevLanguageRef.current = state.languageCode;

    if (!channelChanged && !languageChanged) return;

    const inner = stripMarketPrefix(pathname ?? '/');
    if (inner.startsWith('/user')) return;

    const timer = window.setTimeout(() => {
      router.refresh();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [state, country.channelSlug, urlChannelSlug, hydrated, router, pathname]);

  const setLanguage = useCallback((code: LanguageCode) => {
    setState((prev) => {
      if (prev.languageCode === code) return prev;
      return persistLanguageChange(prev.regionCode, code);
    });
  }, []);

  /** 切换国家 = 切换渠道：整页跳转，确保商品/币种随 URL 渠道重载 */
  const setRegion = useCallback(
    (code: string) => {
      const nextCountry = getCountryOrDefault(code);
      // 未开放的本地站不跳转（列表应已过滤；防旧链接/缓存）
      if (
        nextCountry.code !== 'GLOBAL' &&
        !isLocalMarketCodeEnabled(nextCountry.code)
      ) {
        writePendingRegion(null);
        return;
      }
      // 用户主动选了国际站：视为明确选择，之后不再推荐切到本地站
      if (nextCountry.channelSlug === 'hub-market') {
        dismissMarketSuggestion();
      }
      const next = persistRegionChange(nextCountry.code);
      setState(next);

      const nextMarket = marketSegmentFromChannelSlug(nextCountry.channelSlug);
      const inner = stripMarketPrefix(pathname ?? '/');
      const targetPath =
        inner.startsWith('/products/') && nextMarket !== market
          ? localizePath('/', nextMarket)
          : replaceMarketInPath(pathname ?? '/', nextMarket);

      if (nextMarket !== market) {
        writePendingRegion(nextCountry.code);
        // 不用 replace+refresh：会竞态导致 URL 不变、看起来「没反应」
        window.location.assign(targetPath);
        return;
      }

      writePendingRegion(null);
      router.refresh();
    },
    [market, pathname, router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      region: getRegion(state.regionCode),
      country,
      channel,
      channelSlug: urlChannelSlug,
      language: getLanguage(state.languageCode),
      availableLanguages,
      regionCode: state.regionCode,
      languageCode: state.languageCode,
      market,
      setLanguage,
      setRegion,
      hydrated,
    }),
    [
      state,
      country,
      channel,
      urlChannelSlug,
      availableLanguages,
      market,
      setLanguage,
      setRegion,
      hydrated,
    ],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within LocaleProvider');
  }
  return ctx;
}
