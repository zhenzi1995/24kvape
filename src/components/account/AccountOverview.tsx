'use client';

import Link from 'next/link';
import { useLogto } from '@logto/react';
import { useLogtoUser } from '@/hooks/useLogtoUser';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthSession } from '@/contexts/AuthSessionContext';
import { AccountPagination } from '@/components/account/AccountPagination';
import { ACCOUNT_MENU_ITEMS } from '@/components/account/account-menu';
import { AccountMenuIcon } from '@/components/account/AccountMenuIcon';
import { OrderListItem } from '@/components/account/OrderListItem';
import { ORDERS_PAGE_SIZE } from '@/config/pagination.config';
import { useClientPagination } from '@/hooks/useClientPagination';
import { useSaleorOrders } from '@/hooks/useSaleorOrders';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { storefrontSignOut } from '@/lib/auth/storefront-sign-out';

const STATUS_ICONS = {
  pending_payment: (
    <svg viewBox="0 0 1024 1024" aria-hidden="true">
      <path d="M832 192H192c-53 0-96 43-96 96v448c0 53 43 96 96 96h640c53 0 96-43 96-96V288c0-53-43-96-96-96zM192 256h640c17.7 0 32 14.3 32 32v64H160v-64c0-17.7 14.3-32 32-32z m640 512H192c-17.7 0-32-14.3-32-32V480h704v256c0 17.7-14.3 32-32 32zM256 640h160c17.7 0 32 14.3 32 32s-14.3 32-32 32H256c-17.7 0-32-14.3-32-32s14.3-32 32-32z" />
    </svg>
  ),
  pending_shipment: (
    <svg viewBox="0 0 1024 1024" aria-hidden="true">
      <path d="M640 192c35.3 0 64 28.7 64 64v64h106.7c20.2 0 39.1 9.5 51.2 25.6l76.8 102.4c8.3 11.1 12.8 24.6 12.8 38.4V704c0 35.3-28.7 64-64 64h-26.7c-13.2 47.7-56.9 82.7-108.1 82.7s-94.9-35-108.1-82.7H388.1c-13.2 47.7-56.9 82.7-108.1 82.7s-94.9-35-108.1-82.7H128c-35.3 0-64-28.7-64-64V256c0-35.3 28.7-64 64-64h512zM280 682.7c-29.5 0-53.3 23.9-53.3 53.3s23.9 53.3 53.3 53.3 53.3-23.9 53.3-53.3-23.9-53.3-53.3-53.3z m473.6 0c-29.5 0-53.3 23.9-53.3 53.3s23.9 53.3 53.3 53.3 53.3-23.9 53.3-53.3-23.9-53.3-53.3-53.3zM640 256H128v448h17.9c13.2-47.7 56.9-82.7 108.1-82.7h26c13.2-47.7 56.9-82.7 108.1-82.7h0.1c1.9 0 3.7 0.1 5.5 0.2 0.7 0 1.3 0.1 2 0.2 1.1 0.1 2.2 0.2 3.3 0.3l1.9 0.3c46.9 7.4 83.1 47.2 83.1 95.4V256z m170.7 128H704v192h170.7v-89.6L810.7 384z" />
    </svg>
  ),
  pending_receipt: (
    <svg viewBox="0 0 1024 1024" aria-hidden="true">
      <path d="M880 298.4H521L403.7 186.2a8.15 8.15 0 0 0-5.7-2.2H144c-17.7 0-32 14.3-32 32v592c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V330.4c0-17.7-14.3-32-32-32zM840 768H184V256h188.5l119.6 114.4H840V768z m-484-64h458c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8H356c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8z" />
    </svg>
  ),
  refund: (
    <svg viewBox="0 0 1024 1024" aria-hidden="true">
      <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64z m165.4 618.2l-66-.3L512 563.4l-99.3 118.4-66.1.3c-4.4 0-8-3.5-8-8 0-1.9 0.7-3.7 1.9-5.2l130.1-155L340.5 359a8.32 8.32 0 0 1-1.9-5.2c0-4.4 3.6-8 8-8l66.1.3L512 464.6l99.3-118.4 66-.3c4.4 0 8 3.5 8 8 0 1.9-0.7 3.7-1.9 5.2L553.5 514l130 155c1.2 1.5 1.9 3.3 1.9 5.2 0 4.4-3.6 8-8 8z" />
    </svg>
  ),
} as const;

export function AccountOverview() {
  const { displayName } = useLogtoUser();
  const { languageCode, market } = useLocale();
  const { signOut, clearAllTokens, isAuthenticated } = useLogto();
  const { forceLoggedOut } = useAuthSession();
  const sessionActive = isAuthenticated && !forceLoggedOut;
  const { orders, loading, counts } = useSaleorOrders();
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const {
    pageItems: pageOrders,
    page,
    setPage,
    totalPages,
    pageNumbers,
    showPagination,
  } = useClientPagination(orders, ORDERS_PAGE_SIZE);

  const mobileTools = ACCOUNT_MENU_ITEMS.filter((item) => item.href !== '/user');
  const accountTools = mobileTools.filter((item) =>
    ['orders', 'reviews', 'addresses', 'settings'].includes(item.icon),
  );
  const supportTools = mobileTools.filter((item) =>
    ['help', 'about', 'terms', 'privacy'].includes(item.icon),
  );

  const renderTool = (item: (typeof mobileTools)[number]) => (
    <Link
      key={item.labelKey}
      className="acc-mobile-tool"
      data-icon={item.icon}
      href={lp(item.href)}
    >
      <span className="acc-mobile-tool-ico" aria-hidden="true">
        <AccountMenuIcon name={item.icon} size={18} />
      </span>
      <span className="acc-mobile-tool-label">{t(item.labelKey)}</span>
      <span className="acc-mobile-tool-arrow" aria-hidden="true" />
    </Link>
  );

  return (
    <>
      <div className="acc-welcome">
        <h1>
          {sessionActive
            ? t('account.hello', { name: `${displayName} 👋` })
            : t('account.guestHello')}
        </h1>
        <p>{sessionActive ? t('account.welcome') : t('account.guestWelcome')}</p>
      </div>

      <div className="acc-card acc-card--orders">
        <div className="acc-card-head">
          <h2>{t('account.myOrders')}</h2>
          <Link className="acc-card-more" href={lp('/user/orders')}>
            {t('account.viewAll')}
          </Link>
        </div>
        <div className="acc-order-status">
          <Link className="order-status-item" href={lp('/user/orders?status=pending_payment')}>
            <span className="order-status-icon">
              {STATUS_ICONS.pending_payment}
            {sessionActive && counts.pending_payment > 0 && (
                <span className="order-status-badge">{counts.pending_payment}</span>
              )}
            </span>
            <span className="order-status-label">{t('account.pendingPayment')}</span>
          </Link>
          <Link className="order-status-item" href={lp('/user/orders?status=pending_shipment')}>
            <span className="order-status-icon">
              {STATUS_ICONS.pending_shipment}
              {sessionActive && counts.pending_shipment > 0 && (
                <span className="order-status-badge">{counts.pending_shipment}</span>
              )}
            </span>
            <span className="order-status-label">{t('account.pendingShipment')}</span>
          </Link>
          <Link className="order-status-item" href={lp('/user/orders?status=pending_receipt')}>
            <span className="order-status-icon">
              {STATUS_ICONS.pending_receipt}
              {sessionActive && counts.pending_receipt > 0 && (
                <span className="order-status-badge">{counts.pending_receipt}</span>
              )}
            </span>
            <span className="order-status-label">{t('account.pendingReceipt')}</span>
          </Link>
          <Link className="order-status-item" href={lp('/user/orders?status=refund')}>
            <span className="order-status-icon">{STATUS_ICONS.refund}</span>
            <span className="order-status-label">{t('account.refund')}</span>
          </Link>
        </div>
      </div>

      <div className="acc-mobile-tools">
        <section className="acc-mobile-tools-section" aria-label={t('account.overview')}>
          <div className="acc-mobile-tools-card">{accountTools.map(renderTool)}</div>
        </section>
        <section className="acc-mobile-tools-section" aria-label={t('account.help')}>
          <div className="acc-mobile-tools-card">{supportTools.map(renderTool)}</div>
        </section>
        {sessionActive ? (
          <section className="acc-mobile-tools-section">
            <div className="acc-mobile-tools-card">
              <button
                type="button"
                className="acc-mobile-tool acc-mobile-tool--logout"
                data-icon="logout"
                onClick={() => void storefrontSignOut(signOut, clearAllTokens, market)}
              >
                <span className="acc-mobile-tool-ico" aria-hidden="true">
                  <AccountMenuIcon name="logout" size={18} />
                </span>
                <span className="acc-mobile-tool-label">{t('account.logout')}</span>
                <span className="acc-mobile-tool-arrow" aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : null}
      </div>

      <div className="acc-card acc-card--recent">
        <div className="acc-card-head">
          <h2>{t('account.recentOrders')}</h2>
          <Link className="acc-card-more" href={lp('/user/orders')}>
            {t('account.more')}
          </Link>
        </div>
        {sessionActive && loading ? (
          <div className="acc-order-skeleton" aria-hidden="true">
            {Array.from({ length: 2 }).map((_, i) => (
              <div className="acc-sk-row" key={`acc-sk-${i}`}>
                <div className="acc-sk-thumb" />
                <div className="acc-sk-lines">
                  <div className="acc-sk-line acc-sk-line-lg" />
                  <div className="acc-sk-line acc-sk-line-sm" />
                </div>
              </div>
            ))}
          </div>
        ) : pageOrders.length === 0 ? (
          <p className="acc-empty-note">
            {sessionActive ? t('account.noOrders') : t('account.signInHint')}
          </p>
        ) : (
          <>
            <div className="acc-order-list">
              {pageOrders.map((order) => (
                <OrderListItem
                  key={order.id}
                  order={order}
                  languageCode={languageCode}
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