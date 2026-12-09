'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/sdk';
import { buildReviewStatMap } from '@/lib/comments/review-stats';
import { useLocale } from '@/contexts/LocaleContext';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';

export interface ProductReviewStat {
  count: number;
  stars: number;
  avgRating: number;
  summary: string | null;
}

export interface InitialReviewStat {
  sku: string;
  count: number;
  avgRating: number;
  stars: number;
}

const ReviewStatsContext = createContext<Map<string, ProductReviewStat>>(new Map());

/** 读取某个 SKU 的动态评论统计（来自评论系统，而非 Saleor metadata） */
export function useProductReviewStat(
  sku: string | null | undefined,
): ProductReviewStat | undefined {
  const map = useContext(ReviewStatsContext);
  if (!sku) return undefined;
  return map.get(sku);
}

export function useProductReviewStatsMap(): Map<string, ProductReviewStat> {
  return useContext(ReviewStatsContext);
}

function loadedKey(sku: string) {
  return sku;
}

function initialStatsToMap(rows?: InitialReviewStat[]): Map<string, ProductReviewStat> {
  const map = new Map<string, ProductReviewStat>();
  for (const row of rows ?? []) {
    if (row.count > 0) {
      map.set(row.sku, {
        count: row.count,
        stars: row.stars,
        avgRating: row.avgRating,
        summary: null,
      });
    }
  }
  return map;
}

/**
 * 批量拉取一组 SKU 的真实评论数，供商品卡片动态展示评分行。
 * SSR 可通过 initialStats 注入，避免首屏重复请求。
 */
export function ProductReviewStatsProvider({
  skus,
  initialStats,
  children,
}: {
  skus: string[];
  initialStats?: InitialReviewStat[];
  children: React.ReactNode;
}) {
  const { channelSlug, languageCode } = useLocale();
  const [map, setMap] = useState(() => initialStatsToMap(initialStats));
  const loadedRef = useRef<Set<string>>(new Set());

  const uniqueSkus = useMemo(
    () => [...new Set(skus.filter(Boolean))],
    [skus],
  );

  useEffect(() => {
    const pendingSkus = uniqueSkus.filter((sku) => !loadedRef.current.has(loadedKey(sku)));
    if (!pendingSkus.length) return;

    let cancelled = false;

    const apply = (
      built: ReturnType<typeof buildReviewStatMap>,
      markLoaded: boolean,
    ) => {
      setMap((prev) => {
        const next = new Map(prev);
        for (const [sku, value] of built) {
          const old = next.get(sku);
          next.set(sku, {
            count: value.count,
            stars: value.stars,
            avgRating: value.avgRating,
            // 摘要请求失败/未返回时保留已有摘要
            summary: value.summary ?? old?.summary ?? null,
          });
        }
        return next;
      });
      if (markLoaded) {
        for (const sku of pendingSkus) loadedRef.current.add(loadedKey(sku));
      }
    };

    // 评分数据先到先显示；AI 摘要是附加信息，失败（如 502）不能拖累评分
    const loadStats = async () => {
      try {
        const stats = await api.reviews.stats(pendingSkus, { channel: channelSlug });
        if (cancelled) return;
        apply(buildReviewStatMap(pendingSkus, stats, []), true);
        const summaries = await api.reviews.summaries(pendingSkus, { lang: languageCode });
        if (cancelled || !summaries?.length) return;
        apply(buildReviewStatMap(pendingSkus, stats, summaries), false);
      } catch {
        // 保留已有数据，失败时不标记已加载，下次 SKU 变化时可重试
      }
    };

    // 让出主线程：首屏渲染/交互优先，评论统计在空闲时再请求
    const cancelIdle = scheduleIdle(() => void loadStats(), { timeout: 1500 });

    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [uniqueSkus, channelSlug, languageCode]);

  return (
    <ReviewStatsContext.Provider value={map}>
      {children}
    </ReviewStatsContext.Provider>
  );
}
