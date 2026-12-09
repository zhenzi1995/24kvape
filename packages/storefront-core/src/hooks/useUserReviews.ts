'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import { api } from '@/sdk';
import { useLocale } from '@/contexts/LocaleContext';
import type { CommentsPage } from '@/lib/comments/types';
import { mapCommentToDisplay } from '@/lib/comments/format';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import { safeGetAuthTokens } from '@/lib/auth/logto-safe-token';

const EMPTY_PAGE: CommentsPage = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 20,
  totalPages: 0,
};

let reviewsCache: CommentsPage | null = null;

export function useUserReviews(options?: { lazy?: boolean }) {
  const lazy = options?.lazy ?? false;
  const { client, isAuthenticated } = useRawLogtoClient();
  const { languageCode } = useLocale();
  const [data, setData] = useState<CommentsPage>(() => reviewsCache ?? EMPTY_PAGE);
  const [loading, setLoading] = useState(() => !reviewsCache && !lazy);
  const [error, setError] = useState<string | null>(null);
  const [fetchAllowed, setFetchAllowed] = useState(!lazy);

  const load = useCallback(async () => {
    if (!fetchAllowed) return;
    if (!isAuthenticated) {
      reviewsCache = null;
      setData(EMPTY_PAGE);
      setLoading(false);
      return;
    }

    if (!reviewsCache) {
      setLoading(true);
    }
    setError(null);

    try {
      const auth = await safeGetAuthTokens(client);
      if (!auth) {
        setData(EMPTY_PAGE);
        setLoading(false);
        return;
      }
      const json = await api.reviews.mine(auth);
      reviewsCache = json;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reviews');
      if (!reviewsCache) {
        setData(EMPTY_PAGE);
      }
    } finally {
      setLoading(false);
    }
  }, [client, isAuthenticated, fetchAllowed]);

  useEffect(() => {
    if (!lazy || fetchAllowed) return;
    return scheduleIdle(() => setFetchAllowed(true), { timeout: 6000, delay: 1200 });
  }, [lazy, fetchAllowed]);

  useEffect(() => {
    void load();
  }, [load]);

  const reviews = data.items.map((item) => {
    const display = mapCommentToDisplay(item, languageCode);
    return {
      id: item.id,
      productId: item.product_id,
      productSku: item.product_sku,
      productName: item.product_sku ?? item.product_id,
      emoji: '💬',
      rating: display.stars,
      content: item.content,
      date: display.meta,
      images: display.images,
    };
  });

  return { reviews, loading, error, reload: load };
}
