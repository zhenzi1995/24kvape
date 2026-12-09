'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { useContactSheet } from '@/contexts/ContactSheetContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { SupportIcon } from '@/components/ui/ContactIcons';
import '@/styles/mobile-bottom-nav.css';

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.2 3.5 10.3V21h6.2v-6.2h4.6V21h6.2V10.3L12 3.2z" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.16 14h9.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 21.05 5H6.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 15.37 5.48 17 7 17h12v-2H7.42l.74-1z" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2h19.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z" />
    </svg>
  );
}

function StoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M4.5 9.2 6 5.5h12l1.5 3.7v1.3c0 1-.8 1.8-1.8 1.8S16 11.5 16 10.5s-.8-1.8-1.8-1.8S12.5 9.5 12.5 10.5s-.8 1.8-1.8 1.8S9 11.5 9 10.5 8.2 8.7 7.2 8.7 5.5 9.5 5.5 10.5c0 1-.7 1.7-1.5 1.8V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 20v-5h5v5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MobileBottomNav() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const pathname = usePathname();
  const inner = stripMarketPrefix(pathname ?? '/');
  const { itemCount, hydrated } = useCart();
  const { open, openSheet } = useContactSheet();

  const homeHref = lp('/');
  const storeHref = lp('/shop');
  const cartHref = lp('/cart');
  const accountHref = lp('/user');

  /* 购物车/结算：底部只留结算条，避免和 Tab 叠两层 */
  const hide =
    inner.startsWith('/checkout') ||
    inner.startsWith('/cart') ||
    inner.startsWith('/login') ||
    inner.startsWith('/callback');

  if (hide) return null;

  const homeActive = inner === '/' || inner === '';
  const storeActive = inner === '/shop' || inner.startsWith('/shop/');
  const cartActive = inner.startsWith('/cart');
  /** 底部是客服联系列表，不是 /support FAQ；打开选择层时高亮 */
  const supportActive = open;
  const accountActive = inner.startsWith('/user');
  const badge =
    hydrated && itemCount > 0 ? (itemCount > 99 ? '99+' : String(itemCount)) : null;

  return (
    <nav className="m-tabbar" aria-label={t('nav.tabbar')}>
      <Link
        className={`m-tabbar-item${homeActive ? ' is-active' : ''}`}
        href={homeHref}
        aria-current={homeActive ? 'page' : undefined}
      >
        <span className="m-tabbar-icon">
          <HomeIcon />
        </span>
        <span className="m-tabbar-label">{t('nav.home')}</span>
      </Link>

      <Link
        className={`m-tabbar-item${storeActive ? ' is-active' : ''}`}
        href={storeHref}
        aria-current={storeActive ? 'page' : undefined}
      >
        <span className="m-tabbar-icon">
          <StoreIcon />
        </span>
        <span className="m-tabbar-label">{t('nav.store')}</span>
      </Link>

      <Link
        className={`m-tabbar-item${cartActive ? ' is-active' : ''}`}
        href={cartHref}
        aria-current={cartActive ? 'page' : undefined}
        aria-label={t('nav.cartAria')}
      >
        <span className="m-tabbar-icon">
          <CartIcon />
          {badge && <span className="m-tabbar-badge">{badge}</span>}
        </span>
        <span className="m-tabbar-label">{t('nav.cart')}</span>
      </Link>

      <button
        type="button"
        className={`m-tabbar-item m-tabbar-item--button${supportActive ? ' is-active' : ''}`}
        aria-label={t('nav.support')}
        aria-expanded={open}
        onClick={() => openSheet()}
      >
        <span className="m-tabbar-icon">
          <SupportIcon />
        </span>
        <span className="m-tabbar-label">{t('nav.support')}</span>
      </button>

      <Link
        className={`m-tabbar-item${accountActive ? ' is-active' : ''}`}
        href={accountHref}
        aria-current={accountActive ? 'page' : undefined}
        aria-label={t('nav.accountAria')}
      >
        <span className="m-tabbar-icon">
          <AccountIcon />
        </span>
        <span className="m-tabbar-label">{t('nav.account')}</span>
      </Link>
    </nav>
  );
}
