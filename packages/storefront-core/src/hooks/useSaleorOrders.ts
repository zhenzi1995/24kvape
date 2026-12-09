'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { dedupeFetch } from '@/lib/runtime/dedupe-fetch';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import { useLogto } from '@logto/react';
import { useLocale } from '@/contexts/LocaleContext';
import { translate } from '@/i18n/translate';
import { useSaleorAuth } from '@/contexts/SaleorAuthContext';
import {
  fetchMyOrders,
  mapOrderToTab,
  type AccountOrderTab,
  type SaleorOrder,
} from '@/lib/saleor/account';

// 跨页面导航的内存缓存：切回订单/概览页时立即用缓存渲染，再后台静默刷新，
// 避免每次切换都重新进入 loading、重复请求造成的卡顿。
let ordersCache: { token: string; data: SaleorOrder[] } | null = null;

export function useSaleorOrders() {
  const { isAuthenticated } = useLogto();
  const { languageCode } = useLocale();
  const { token, ready, error: authError, ensureToken, retryAuth } = useSaleorAuth();
  const [orders, setOrders] = useState<SaleorOrder[]>(() => ordersCache?.data ?? []);
  const [loading, setLoading] = useState(() => !ordersCache);
  const [error, setError] = useState<string | null>(null);
  const ensureOnceRef = useRef(false);

  useEffect(() => {
    if (ensureOnceRef.current) return;
    ensureOnceRef.current = true;
    return scheduleIdle(() => {
      void ensureToken();
    }, { timeout: 5000, delay: 300 });
  }, [ensureToken]);

  const load = useCallback(async () => {
    if (!ready) return;

    if (!isAuthenticated || !token) {
      ordersCache = null;
      setOrders([]);
      setLoading(false);
      return;
    }

    // 已有缓存时不进入 loading，做后台静默刷新
    if (!(ordersCache && ordersCache.token === token)) {
      setLoading(true);
    }
    try {
      const list = await dedupeFetch(`my-orders:${token}`, () => fetchMyOrders(token, 20));
      ordersCache = { token, data: list };
      setOrders(list);
      setError(null);
    } catch {
      setError(translate(languageCode, 'account.ordersLoadFailed'));
      if (!(ordersCache && ordersCache.token === token)) {
        setOrders([]);
      }
    } finally {
      setLoading(false);
    }
  }, [ready, isAuthenticated, token, languageCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = {
    pending_payment: orders.filter((o) => mapOrderToTab(o) === 'pending_payment')
      .length,
    pending_shipment: orders.filter((o) => mapOrderToTab(o) === 'pending_shipment')
      .length,
    pending_receipt: orders.filter((o) => mapOrderToTab(o) === 'pending_receipt')
      .length,
  };

  const filterByTab = (tab: AccountOrderTab | 'completed' | null) => {
    if (!tab) return orders;
    if (tab === 'completed') {
      return orders.filter((o) => mapOrderToTab(o) === 'other');
    }
    if (tab === 'other') return orders;
    return orders.filter((o) => mapOrderToTab(o) === tab);
  };

  return {
    orders,
    loading: !ready || loading,
    error: error ?? authError,
    counts,
    filterByTab,
    reload: load,
    retryAuth,
  };
}
