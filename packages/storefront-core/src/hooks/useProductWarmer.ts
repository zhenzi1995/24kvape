'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { warmProductEntry } from '@/lib/catalog/warm-product';
import type { ProductListItem } from '@/lib/saleor/types';

/**
 * 商品卡/盲盒卡通用预热：返回 (product, href) => { onMouseEnter, onFocus }。
 * 触屏设备内部直接跳过，避免滑动列表时触发请求风暴。
 */
export function useProductWarmer() {
  const router = useRouter();
  const { channelSlug } = useLocale();

  return useCallback(
    (product: ProductListItem, href: string) => {
      const warm = () =>
        warmProductEntry(product, channelSlug, {
          href,
          prefetchRoute: (h) => router.prefetch(h),
        });
      return { onMouseEnter: warm, onFocus: warm };
    },
    [router, channelSlug],
  );
}
