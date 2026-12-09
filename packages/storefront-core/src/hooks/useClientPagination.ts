'use client';

import { useEffect, useMemo, useState } from 'react';

export function useClientPagination<T>(items: T[], pageSize: number, resetKey?: unknown) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [resetKey, items.length]);

  const safePage = Math.min(page, totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set<number>([1, totalPages, safePage]);
    for (let i = safePage - 1; i <= safePage + 1; i += 1) {
      if (i > 1 && i < totalPages) pages.add(i);
    }
    return [...pages].sort((a, b) => a - b);
  }, [safePage, totalPages]);

  return {
    page: safePage,
    setPage,
    totalPages,
    pageItems,
    pageNumbers,
    showPagination: totalPages > 1,
  };
}
