'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import type { Money } from '@/lib/saleor/types';
import type { QuickAddProduct } from '@/lib/saleor/product-quick-add';
import {
  getCachedQuickAdd,
  prefetchQuickAdd,
  preloadQuickAddImages,
  primeQuickAddCache,
} from '@/lib/cart/quick-add-cache';
import { QuickAddModal } from '@/components/cart/QuickAddModal';

export interface QuickAddPreview {
  id: string;
  slug: string;
  name: string;
  thumbnail?: string | null;
  price?: Money | null;
}

interface QuickAddContextValue {
  openQuickAdd: (
    slug: string,
    preview?: QuickAddPreview,
    seed?: QuickAddProduct | null,
  ) => void;
  closeQuickAdd: () => void;
  prefetchQuickAdd: (slug: string, channel?: string) => void;
  primeQuickAdd: (product: QuickAddProduct) => void;
}

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [preview, setPreview] = useState<QuickAddPreview | null>(null);

  const prefetch = useCallback((nextSlug: string, channel?: string) => {
    void prefetchQuickAdd(nextSlug, channel);
  }, []);

  const primeQuickAdd = useCallback((product: QuickAddProduct) => {
    primeQuickAddCache(product);
  }, []);

  const openQuickAdd = useCallback(
    (nextSlug: string, nextPreview?: QuickAddPreview, seed?: QuickAddProduct | null) => {
      if (seed) {
        primeQuickAddCache(seed);
      } else if (nextPreview?.thumbnail) {
        preloadQuickAddImages({ thumbnail: nextPreview.thumbnail });
      }
      setPreview(nextPreview ?? null);
      setSlug(nextSlug);
      void prefetchQuickAdd(nextSlug);
    },
    [],
  );

  const closeQuickAdd = useCallback(() => {
    setSlug(null);
    setPreview(null);
  }, []);

  const value = useMemo(
    () => ({
      openQuickAdd,
      closeQuickAdd,
      prefetchQuickAdd: prefetch,
      primeQuickAdd,
    }),
    [openQuickAdd, closeQuickAdd, prefetch, primeQuickAdd],
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      {slug ? (
        <QuickAddModal
          slug={slug}
          preview={preview}
          initialProduct={getCachedQuickAdd(slug)}
          onClose={closeQuickAdd}
        />
      ) : null}
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) {
    throw new Error('useQuickAdd must be used within QuickAddProvider');
  }
  return ctx;
}
