'use client';

import { useTranslation } from '@/i18n';

interface AccountPaginationProps {
  page: number;
  totalPages: number;
  pageNumbers: number[];
  onPageChange: (page: number) => void;
}

export function AccountPagination({
  page,
  totalPages,
  pageNumbers,
  onPageChange,
}: AccountPaginationProps) {
  const { t } = useTranslation();

  if (totalPages <= 1) return null;

  const go = (next: number, el?: HTMLElement | null) => {
    onPageChange(next);
    el?.blur();
    // 翻页后滚回列表顶，避免停在底栏附近误以为没内容
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const list = document.querySelector('.acc-order-list, .acc-panel');
        list?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }
  };

  return (
    <nav className="acc-order-pagination" aria-label={t('orders.pagination')}>
      <button
        type="button"
        className="acc-page-btn"
        aria-label={t('orders.prevPage')}
        disabled={page <= 1}
        onClick={(e) => go(Math.max(1, page - 1), e.currentTarget)}
      >
        ‹
      </button>
      {pageNumbers.map((p, i) => {
        const prev = pageNumbers[i - 1];
        const showEllipsis = prev != null && p - prev > 1;
        const active = page === p;
        return (
          <span key={p} className="acc-page-group">
            {showEllipsis && <span className="acc-page-ellipsis">…</span>}
            <button
              type="button"
              className={`acc-page-btn${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => go(p, e.currentTarget)}
            >
              <span className="acc-page-num">{p}</span>
            </button>
          </span>
        );
      })}
      <button
        type="button"
        className="acc-page-btn"
        aria-label={t('orders.nextPage')}
        disabled={page >= totalPages}
        onClick={(e) => go(Math.min(totalPages, page + 1), e.currentTarget)}
      >
        ›
      </button>
    </nav>
  );
}
