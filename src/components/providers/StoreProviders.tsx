'use client';

import { setRuntimeEnabledLocalMarkets } from '@/config/local-markets-runtime';
import { setRuntimeOrderMin } from '@/lib/cart/quantity';
import { LocaleProvider } from '@/contexts/LocaleContext';
import { CartProvider } from '@/contexts/CartContext';
import { QuickAddProvider } from '@/contexts/QuickAddContext';
import { SaleorAuthProvider } from '@/contexts/SaleorAuthContext';
import { ContactSheetProvider } from '@/contexts/ContactSheetContext';
import { ContactChannelSheet } from '@/components/contact/ContactChannelSheet';
import { AppWarmup } from '@/components/bootstrap/AppWarmup';
import type { LanguageCode } from '@/config/store.config';

/** 必须包在 MarketPathProvider 内，保证 Locale 与 SSR market / language 一致 */
export function StoreProviders({
  children,
  initialLanguage,
  enabledMarketCodes,
  orderMin,
}: {
  children: React.ReactNode;
  initialLanguage?: LanguageCode;
  /** 服务端已解析的本地市场开关，同步到客户端 runtime */
  enabledMarketCodes?: string[];
  orderMin?: { retail: number; wholesale: number };
}) {
  // 渲染期同步，保证子组件首屏（国家列表等）已按插件开关过滤
  setRuntimeEnabledLocalMarkets(
    enabledMarketCodes === undefined ? null : enabledMarketCodes,
  );

  setRuntimeOrderMin(orderMin);

  return (
    <LocaleProvider initialLanguage={initialLanguage}>
      <SaleorAuthProvider>
        <CartProvider>
          <QuickAddProvider>
            <ContactSheetProvider>
              <AppWarmup />
              {children}
              <ContactChannelSheet />
            </ContactSheetProvider>
          </QuickAddProvider>
        </CartProvider>
      </SaleorAuthProvider>
    </LocaleProvider>
  );
}
