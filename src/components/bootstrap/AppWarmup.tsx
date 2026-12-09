'use client';

import { useEffect } from 'react';
import { prefetchNavCollections } from '@/lib/catalog/nav-cache';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';

/** 空闲仅预热导航；不做集合/客服预拉，避免抢主线程与带宽 */
export function AppWarmup() {
  useEffect(() => {
    return scheduleIdle(() => {
      void prefetchNavCollections();
    }, { timeout: 12000, delay: 4000 });
  }, []);

  return null;
}
