import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { NavigationProgress } from '@/components/layout/NavigationProgress';
import { MarketPathProvider } from '@/hooks/MarketPathProvider';
import { StoreProviders } from '@/components/providers/StoreProviders';
import { SiteChromeEffects } from '@/components/layout/SiteChromeEffects';
import { FixedSideDock } from '@/components/layout/FixedSideDock';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { PrivacyConsent } from '@/components/layout/PrivacyConsent';
import { MarketSuggestion } from '@/components/layout/MarketSuggestion';
import { MerchantTrustBadge } from '@/components/trust/MerchantTrustBadge';
import type { LanguageCode } from '@/config/store.config';

/**
 * 服务端 Layout 壳：Header / children / Footer 为兄弟节点。
 * 勿整页包进一个 Client Component，否则 children 流式插入时 Footer 会大幅下移（CLS）。
 * 路由切换的即时反馈统一由各路由的 loading.tsx 提供。
 */
export function SiteLayout({
  children,
  market,
  innerPath,
  initialLanguage,
  enabledMarketCodes,
  orderMin,
}: {
  children: React.ReactNode;
  market: string;
  innerPath: string;
  initialLanguage?: LanguageCode;
  enabledMarketCodes?: string[];
  orderMin?: { retail: number; wholesale: number };
}) {
  return (
    <MarketPathProvider market={market}>
      <StoreProviders
        initialLanguage={initialLanguage}
        enabledMarketCodes={enabledMarketCodes}
        orderMin={orderMin}
      >
        <SiteChromeEffects />
        <NavigationProgress />
        <Header ssrInnerPath={innerPath} />
        <div className="nav-scrim" />
        <main className="page-fade">{children}</main>
        <Footer market={market} />
        <MerchantTrustBadge />
        <FixedSideDock />
        <MobileBottomNav />
        <PrivacyConsent />
        <MarketSuggestion />
      </StoreProviders>
    </MarketPathProvider>
  );
}
