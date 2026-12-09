'use client';

import { useEffect, useState } from 'react';
import { useLogto } from '@logto/react';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import { api } from '@/sdk';
import { dedupeFetch } from '@/lib/runtime/dedupe-fetch';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import { safeGetAuthTokens } from '@/lib/auth/logto-safe-token';

const resultCache = new Map<string, boolean>();

/**
 * 判断当前登录用户是否「已购买并收货」某个产品，从而是否有资格评论。
 * 延迟 + 去重，不阻塞详情首屏。
 */
export function useCanReviewProduct(product: {
  slug?: string | null;
  name?: string | null;
}) {
  const { isAuthenticated, isLoading: authLoading } = useLogto();
  const { client } = useRawLogtoClient();
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const slug = product.slug?.trim();
    const name = product.name?.trim();

    if (authLoading) return;

    if (!isAuthenticated || (!slug && !name)) {
      setCanReview(false);
      setLoading(false);
      return;
    }

    const cacheKey = `${slug ?? ''}|${name ?? ''}`;
    if (resultCache.has(cacheKey)) {
      setCanReview(resultCache.get(cacheKey) ?? false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const cancelSchedule = scheduleIdle(() => {
      void dedupeFetch(`can-review:${cacheKey}`, async () => {
        const auth = await safeGetAuthTokens(client);
        if (!auth) return false;
        return api.reviews.canReview({ slug, name }, auth);
      })
        .then((allowed) => {
          resultCache.set(cacheKey, allowed);
          if (!cancelled) {
            setCanReview(allowed);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setCanReview(false);
            setLoading(false);
          }
        });
    }, { timeout: 6000, delay: 800 });

    return () => {
      cancelled = true;
      cancelSchedule();
    };
  }, [authLoading, client, isAuthenticated, product.name, product.slug]);

  return { canReview, loading };
}
