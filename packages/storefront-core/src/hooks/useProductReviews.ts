'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CommentsPage } from '@/lib/comments/types';
import type { ProductReviewSeed } from '@/lib/comments/product-review-seed';
import { mapCommentToDisplay, ratingToScore } from '@/lib/comments/format';
import { api } from '@/sdk';
import { dedupeFetch } from '@/lib/runtime/dedupe-fetch';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import { useLocale } from '@/contexts/LocaleContext';
import { REVIEW_PAGE_SIZE } from '@/config/pagination.config';
import { useContentAccessToken } from '@/hooks/useContentAccessToken';
import { isContentEngineEnabled } from '@/lib/content/client';

const EMPTY_PAGE: CommentsPage = {
  items: [],
  total: 0,
  page: 1,
  pageSize: REVIEW_PAGE_SIZE,
  totalPages: 0,
};

function pageFromSeed(seed: ProductReviewSeed): CommentsPage {
  return seed.firstPage;
}

export function useProductReviews(
  productSku: string | null,
  seed: ProductReviewSeed | null = null,
) {
  const { languageCode, channelSlug } = useLocale();
  const { auth } = useContentAccessToken();
  const contentAuth = isContentEngineEnabled() ? auth : undefined;
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CommentsPage>(() =>
    seed ? pageFromSeed(seed) : EMPTY_PAGE,
  );
  const [avgScore, setAvgScore] = useState<number | null>(seed?.avgScore ?? null);
  const [summaries, setSummaries] = useState<string[]>(seed?.summaries ?? []);
  const [initialLoading, setInitialLoading] = useState(!seed);
  const [paging, setPaging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchAllowed, setFetchAllowed] = useState(Boolean(seed));
  const pageCache = useRef<Map<number, CommentsPage>>(new Map());
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setPage(1);
    setError(null);
    pageCache.current.clear();

    if (seed && productSku) {
      pageCache.current.set(1, pageFromSeed(seed));
      setData(pageFromSeed(seed));
      setAvgScore(seed.avgScore);
      setSummaries(seed.summaries);
      setInitialLoading(false);
      setFetchAllowed(true);
      return;
    }

    setData(EMPTY_PAGE);
    setAvgScore(null);
    setSummaries([]);
    setInitialLoading(Boolean(productSku));
    setFetchAllowed(false);

    if (!productSku) return;

    return scheduleIdle(() => setFetchAllowed(true), { timeout: 4000, delay: 900 });
  }, [productSku, seed]);

  const loadMeta = useCallback(async (sku: string) => {
    try {
      const stats = await dedupeFetch(`review-stats:${sku}:${channelSlug}`, () =>
        api.reviews.stats([sku], { channel: channelSlug }),
      );
      const stat = stats?.find((s) => s.sku === sku);
      if (stat && stat.count > 0) {
        setAvgScore(ratingToScore(stat.avgRating));
      }
    } catch {
      // 元数据失败不阻塞列表
    }
  }, [channelSlug]);

  const authKey = contentAuth?.accessToken ? 'auth' : 'anon';
  const fetchPage = useCallback(async (sku: string, targetPage: number) => {
    return dedupeFetch(`reviews:${sku}:${channelSlug}:${targetPage}:${authKey}`, async () => {
      return api.reviews.list({
        sku,
        page: targetPage,
        pageSize: REVIEW_PAGE_SIZE,
        channel: channelSlug,
        auth: contentAuth,
      });
    });
  }, [channelSlug, contentAuth, authKey]);

  // 有 SSR seed 时，延迟刷新第一页（不抢首屏带宽）
  useEffect(() => {
    if (!productSku || !seed) return;
    let cancelled = false;

    const cancel = scheduleIdle(() => {
      void fetchPage(productSku, 1).then((result) => {
        if (cancelled) return;
        pageCache.current.set(1, result);
        setData((prev) => (page === 1 ? result : prev));
      });
    }, { timeout: 8000, delay: 2000 });

    return () => {
      cancelled = true;
      cancel();
    };
  }, [productSku, seed, fetchPage, reloadNonce, page]);

  // 登录态变化后清缓存，补拉可能存在的登录读字段
  const prevAuthKey = useRef(authKey);
  useEffect(() => {
    if (!isContentEngineEnabled()) return;
    if (prevAuthKey.current === authKey) return;
    prevAuthKey.current = authKey;
    pageCache.current.clear();
    setReloadNonce((n) => n + 1);
  }, [authKey]);

  useEffect(() => {
    if (!productSku || !fetchAllowed) return;

    const cached = pageCache.current.get(page);
    if (cached) {
      setData(cached);
      setPaging(false);
      setInitialLoading(false);
      return;
    }

    let cancelled = false;
    const isFirstLoad = page === 1 && pageCache.current.size === 0;

    if (isFirstLoad) {
      setInitialLoading(true);
    } else {
      setPaging(true);
    }
    setError(null);

    void fetchPage(productSku, page)
      .then((result) => {
        if (cancelled) return;
        pageCache.current.set(page, result);
        setData(result);
        if (page === 1 && !seed) {
          void loadMeta(productSku);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load reviews');
        if (isFirstLoad) setData(EMPTY_PAGE);
      })
      .finally(() => {
        if (cancelled) return;
        setInitialLoading(false);
        setPaging(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productSku, page, fetchAllowed, fetchPage, loadMeta, seed, reloadNonce]);

  // 预取相邻页
  useEffect(() => {
    if (!productSku || !fetchAllowed || data.totalPages <= 1) return;

    for (const p of [page - 1, page + 1]) {
      if (p < 1 || p > data.totalPages || pageCache.current.has(p)) continue;
      void fetchPage(productSku, p).then((result) => {
        pageCache.current.set(p, result);
      });
    }
  }, [productSku, page, data.totalPages, fetchAllowed, fetchPage]);

  const reviews = data.items.map((item) => mapCommentToDisplay(item, languageCode));

  const total = seed && page === 1 && data.total === 0 ? seed.total : data.total;

  return {
    reviews,
    total,
    avgScore,
    summaries,
    page,
    totalPages: data.totalPages,
    setPage,
    initialLoading,
    paging,
    loading: initialLoading,
    error,
    reload: () => {
      pageCache.current.clear();
      setPage(1);
      setFetchAllowed(true);
      setReloadNonce((n) => n + 1);
    },
  };
}
