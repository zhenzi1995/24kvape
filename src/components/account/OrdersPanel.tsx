'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import type { OrderStatus } from '@/lib/account-mock';
import { ORDERS_PAGE_SIZE } from '@/config/pagination.config';
import { useLocale } from '@/contexts/LocaleContext';
import { AccountPagination } from '@/components/account/AccountPagination';
import { OrderListItem } from '@/components/account/OrderListItem';
import { useClientPagination } from '@/hooks/useClientPagination';
import { useSaleorOrders } from '@/hooks/useSaleorOrders';
import { useUserReviews } from '@/hooks/useUserReviews';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { brandKey } from '@/config/brand';

type BankTransferNotice = {
  orderNumber: string;
  paymentData: {
    amount?: number;
    currency?: string;
    transferReference?: string;
    instructions?: string | null;
    account?: {
      accountName?: string;
      bankName?: string;
      accountNumber?: string;
      routingOrBic?: string | null;
      extraNote?: string | null;
    } | null;
  };
};

function OrdersContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status') as OrderStatus | null;
  const placed = searchParams.get('placed');
  const pay = searchParams.get('pay');
  const { languageCode } = useLocale();
  const { orders, loading, error, counts, filterByTab, retryAuth } = useSaleorOrders();
  const { reviews } = useUserReviews({ lazy: true });
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const [bankNotice, setBankNotice] = useState<BankTransferNotice | null>(null);
  const reviewedProductIds = useMemo(
    () => new Set(reviews.map((review) => review.productId).filter(Boolean)),
    [reviews],
  );

  useEffect(() => {
    if (pay !== 'bank') return;
    try {
      const raw = sessionStorage.getItem(brandKey('bank-transfer'));
      if (!raw) return;
      const parsed = JSON.parse(raw) as BankTransferNotice;
      setBankNotice(parsed);
      sessionStorage.removeItem(brandKey('bank-transfer'));
    } catch {
      /* ignore */
    }
  }, [pay]);

  const filtered = status ? filterByTab(status) : orders;

  const {
    pageItems: pageOrders,
    page,
    setPage,
    totalPages,
    pageNumbers,
    showPagination,
  } = useClientPagination(filtered, ORDERS_PAGE_SIZE, status);

  const orderTabs = useMemo(
    () => [
      { key: 'all' as const, label: t('orders.tab.all'), href: lp('/user/orders') },
      {
        key: 'pending_payment' as const,
        label: t('account.pendingPayment'),
        href: lp('/user/orders?status=pending_payment'),
      },
      {
        key: 'pending_shipment' as const,
        label: t('account.pendingShipment'),
        href: lp('/user/orders?status=pending_shipment'),
      },
      {
        key: 'pending_receipt' as const,
        label: t('account.pendingReceipt'),
        href: lp('/user/orders?status=pending_receipt'),
      },
      {
        key: 'refund' as const,
        label: t('account.refund'),
        href: lp('/user/orders?status=refund'),
      },
    ],
    [t, lp],
  );

  const authErrors = [
    t('auth.sessionExpired'),
    t('auth.tokenFailed'),
    t('auth.syncFailed'),
  ];
  const showRetry = error != null && authErrors.includes(error);

  return (
    <>
      <div className="acc-welcome">
        <h1>{t('account.ordersTitle')}</h1>
        <p>{t('account.ordersSubtitle')}</p>
      </div>

      {(placed || bankNotice) && (
        <div className="acc-card" style={{ marginBottom: '1rem' }}>
          {placed ? (
            <p>
              {t('checkout.successThanks', { number: placed })}
            </p>
          ) : null}
          {bankNotice?.paymentData?.account ? (
            <div style={{ marginTop: placed ? '0.75rem' : 0 }}>
              <p>{t('pay.bank.hint')}</p>
              {bankNotice.paymentData.instructions ? (
                <p>{bankNotice.paymentData.instructions}</p>
              ) : null}
              <p>
                {t('pay.bank.accountName')}:{' '}
                {bankNotice.paymentData.account.accountName}
              </p>
              <p>
                {t('pay.bank.bankName')}:{' '}
                {bankNotice.paymentData.account.bankName}
              </p>
              <p>
                {t('pay.bank.accountNumber')}:{' '}
                {bankNotice.paymentData.account.accountNumber}
              </p>
              {bankNotice.paymentData.account.routingOrBic ? (
                <p>
                  {t('pay.bank.routing')}:{' '}
                  {bankNotice.paymentData.account.routingOrBic}
                </p>
              ) : null}
              {placed ? (
                <p>
                  {t('pay.bank.reference')}: {placed}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {error && (
        <p className="acc-empty-note" style={{ color: '#c0392b' }}>
          {error}
          {showRetry && (
            <>
              {' '}
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#e85d04',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
                onClick={() => void retryAuth()}
              >
                {t('auth.retry')}
              </button>
            </>
          )}
        </p>
      )}

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('account.orderList')}</h2>
        </div>
        <div className="acc-order-tabs acc-order-tabs-bar">
          {orderTabs.map((tab) => {
            const active =
              tab.key === 'all' ? !status : status === tab.key;
            const tabCount =
              tab.key === 'all' || tab.key === 'refund'
                ? 0
                : counts[tab.key];
            return (
              <Link
                key={tab.key}
                className={`acc-order-tab${active ? ' is-active' : ''}`}
                href={tab.href}
              >
                {tab.label}
                {tabCount > 0 && (
                  <span className="acc-order-tab-badge">{tabCount}</span>
                )}
              </Link>
            );
          })}
        </div>

        {loading ? (
          <p className="acc-empty-note">{t('account.loadingOrders')}</p>
        ) : filtered.length === 0 ? (
          <p className="acc-empty-note">{t('account.noOrdersInTab')}</p>
        ) : (
          <>
            <div className="acc-order-list">
              {pageOrders.map((order) => (
                <OrderListItem
                  key={order.id}
                  order={order}
                  languageCode={languageCode}
                  reviewedProductIds={reviewedProductIds}
                />
              ))}
            </div>

            {showPagination && (
              <AccountPagination
                page={page}
                totalPages={totalPages}
                pageNumbers={pageNumbers}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}

export function OrdersPanel() {
  const { t } = useTranslation();

  return (
    <Suspense fallback={<p className="acc-empty-note">{t('account.loadingOrders')}</p>}>
      <OrdersContent />
    </Suspense>
  );
}
