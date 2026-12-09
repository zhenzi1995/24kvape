'use client';

import { type ReactNode } from 'react';
import {
  DEFAULT_MARKET_SEGMENT,
  isValidMarketSegment,
} from '@/config/store.config';
import { MarketPathContext } from '@/hooks/MarketPathContext';

/** 由服务端 layout 注入 market，避免 useParams 在 SSR 为空导致水合不一致 */
export function MarketPathProvider({
  market,
  children,
}: {
  market: string;
  children: ReactNode;
}) {
  const value = isValidMarketSegment(market)
    ? market.toLowerCase()
    : DEFAULT_MARKET_SEGMENT;
  return (
    <MarketPathContext.Provider value={value}>{children}</MarketPathContext.Provider>
  );
}
