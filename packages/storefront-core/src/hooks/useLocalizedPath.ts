'use client';

import { useCallback, useContext, useMemo } from 'react';
import { useParams } from 'next/navigation';
import {
  DEFAULT_MARKET_SEGMENT,
  isValidMarketSegment,
} from '@/config/store.config';
import { localizePath } from '@/lib/market/market-path';
import { MarketPathContext } from '@/hooks/MarketPathContext';

function resolveMarket(
  fromContext: string | null,
  fromParams: string | string[] | undefined,
): string {
  if (fromContext && isValidMarketSegment(fromContext)) {
    return fromContext.toLowerCase();
  }
  const raw = Array.isArray(fromParams) ? fromParams[0] : fromParams;
  if (typeof raw === 'string' && isValidMarketSegment(raw)) {
    return raw.toLowerCase();
  }
  return DEFAULT_MARKET_SEGMENT;
}

export function useLocalizedPath() {
  const ctxMarket = useContext(MarketPathContext);
  const params = useParams();
  const market = useMemo(
    () => resolveMarket(ctxMarket, params?.market),
    [ctxMarket, params?.market],
  );

  const lp = useCallback(
    (path: string) => localizePath(path, market),
    [market],
  );

  return { lp, market };
}
