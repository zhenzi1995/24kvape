'use client';

import Link from 'next/link';
import { useLogto } from '@logto/react';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { savePostLoginMarket } from '@/lib/auth/logto-callback';
import { storefrontSignOut } from '@/lib/auth/storefront-sign-out';
import { startStorefrontLogtoSignIn } from '@/lib/auth/start-logto-sign-in';
import { useLogtoUser } from '@/hooks/useLogtoUser';
import { UserAvatar } from '@/components/user/UserAvatar';
import { LanguageMenu } from '@/components/locale/LanguageMenu';
import { NavMenu } from '@/components/layout/NavMenu';
import { NavSearch } from '@/components/layout/NavSearch';
import { MobileNavDrawer } from '@/components/layout/MobileNavDrawer';
import { useCart } from '@/contexts/CartContext';
import { useSaleorAuth } from '@/contexts/SaleorAuthContext';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useLocale } from '@/contexts/LocaleContext';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { formatCurrency } from '@/lib/locale';
import { StatusToast } from '@/components/ui/StatusToast';
import { useTimedToast } from '@/hooks/useTimedToast';
import { BRAND } from '@/config/brand';

function accountSubTitleKey(innerPath: string): string | null {
  if (innerPath === '/user' || !innerPath.startsWith('/user/')) {
    if (innerPath.startsWith('/policies/privacy')) return 'account.privacy';
    return null;
  }
  if (innerPath.startsWith('/user/orders')) return 'account.orders';
  if (innerPath.startsWith('/user/reviews')) return 'account.reviews';
  if (innerPath.startsWith('/user/addresses')) return 'account.addresses';
  if (innerPath.startsWith('/user/settings')) return 'account.settings';
  if (innerPath.startsWith('/user/locale')) return 'account.locale';
  return 'account.backToCenter';
}

function CartIcon() {
  return (
    <svg viewBox="0 0 1024 1024" aria-hidden="true">
      <path d="M373.3 916.1c32.8 0 59.4-26.6 59.5-59.4 0-32.8-26.6-59.4-59.5-59.4-32.8 0-59.4 26.6-59.4 59.4 0 32.8 26.6 59.4 59.4 59.4z m396.2 0c32.8 0 59.4-26.6 59.5-59.4 0-32.8-26.6-59.4-59.5-59.4-32.8 0-59.4 26.6-59.4 59.4 0 32.8 26.6 59.4 59.4 59.4z m-684.2-815.1l90.3 17.4c49.9 9.6 88.7 49.2 97.2 99.4l2.3 13.8 486.2 0c91.4 0 165.5 74.1 165.5 165.5 0 8.8-0.7 17.6-2.1 26.3l-28.9 179.1c-12.6 78.3-80.2 135.8-159.4 135.8l-335.9 0c-80.8 0-149.1-59.7-160-139.6l-43-314.8-0.5-2.3-8.4-49.6c-2.5-15-14.2-26.9-29.1-29.8l-90.3-17.4c-23.1-4.4-38.3-26.8-33.9-49.9 4.4-23.1 26.8-38.3 50-33.9z m676 216l-473.2 0 36.9 270.1c5.2 37.7 37.4 65.9 75.5 65.9l335.9 0c37.4 0 69.3-27.1 75.2-64.1l28.9-179c0.7-4.2 1-8.5 1-12.8 0-44.3-35.9-80.2-80.2-80.1z" />
    </svg>
  );
}

function HomeMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 10.6 12 4l8 6.6V20a1 1 0 0 1-1 1h-5.2v-6.2H10.2V21H5a1 1 0 0 1-1-1v-9.4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Logo() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();

  return (
    <Link
      className="nav-logo"
      href={lp('/')}
      title={BRAND.name}
      aria-label={t('nav.homeAria')}
    >
      <BrandLogo variant="nav" />
    </Link>
  );
}

export function Header({ ssrInnerPath }: { ssrInnerPath: string }) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const { market, languageCode, region } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  // 静态打包的布局不知道当前页，直接用 usePathname（预渲染时就是该页真实路径）
  const [innerPath, setInnerPath] = useState(() =>
    process.env.NEXT_PUBLIC_STATIC_EXPORT === '1'
      ? stripMarketPrefix(pathname || ssrInnerPath)
      : ssrInnerPath,
  );

  useEffect(() => {
    setInnerPath(stripMarketPrefix(pathname || ssrInnerPath));
  }, [pathname, ssrInnerPath]);
  const accountTitleKey = useMemo(() => accountSubTitleKey(innerPath), [innerPath]);
  const isAccountSub = Boolean(accountTitleKey);
  const isAccountHome = innerPath === '/user';
  const { isAuthenticated, signOut, clearAllTokens } = useLogto();
  const { displayName, email, picture } = useLogtoUser();
  const { items, itemCount, hydrated } = useCart();
  const { ensureToken } = useSaleorAuth();
  const signInToast = useTimedToast(4000);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const cartTotal = useMemo(
    () => items.reduce((sum, i) => sum + i.amount * i.quantity, 0),
    [items],
  );
  const cartCurrency = items[0]?.currency ?? region.currency;
  const cartTotalLabel =
    hydrated && itemCount > 0
      ? formatCurrency(cartTotal, cartCurrency, languageCode)
      : formatCurrency(0, cartCurrency, languageCode);

  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  useEffect(() => {
    const onCloseDrawer = () => closeMenu();
    window.addEventListener('24kvape-close-nav-drawer', onCloseDrawer);
    return () => window.removeEventListener('24kvape-close-nav-drawer', onCloseDrawer);
  }, [closeMenu]);

  const warmAccountRoutes = useCallback(() => {
    router.prefetch(lp('/user'));
    router.prefetch(lp('/user/orders'));
    router.prefetch(lp('/user/reviews'));
    router.prefetch(lp('/user/addresses'));
    if (isAuthenticated) {
      void ensureToken();
    }
  }, [router, lp, isAuthenticated, ensureToken]);

  const handleAccountClick = async (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      savePostLoginMarket(market);
      try {
        await startStorefrontLogtoSignIn(languageCode);
      } catch {
        // 不写进顶栏，避免撑乱导航；用底部 toast 提示
        signInToast.show(t('nav.signInError'));
      }
    }
  };

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    await storefrontSignOut(signOut, clearAllTokens, market);
  };

  return (
    <div
      className={`site-chrome-head${isAccountHome ? ' site-chrome-head--account-home' : ''}`}
    >
      <header
        className={`nav${isAccountSub ? ' nav--account-sub' : ''}${isAccountHome ? ' nav--account-home' : ''}`}
      >
      <Link
        className={`nav-home${innerPath === '/' ? ' is-active' : ''}`}
        href={lp('/')}
        aria-label={t('nav.home')}
      >
        <HomeMark />
      </Link>

      <div className="nav-brand">
        <Logo />
        <NavMenu />
      </div>

      <NavSearch />

      <button
        className="nav-burger"
        type="button"
        aria-label={t('nav.menu')}
        aria-expanded={menuOpen}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          window.dispatchEvent(new Event('24kvape-close-search'));
          setMenuOpen((v) => !v);
        }}
      >
        {menuOpen ? (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 7l10 10M17 7 7 17"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect
              x="4.25"
              y="4.25"
              width="6"
              height="6"
              rx="1.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <rect
              x="13.75"
              y="4.25"
              width="6"
              height="6"
              rx="1.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <rect
              x="4.25"
              y="13.75"
              width="6"
              height="6"
              rx="1.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <rect
              x="13.75"
              y="13.75"
              width="6"
              height="6"
              rx="1.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        )}
      </button>

      {isAccountSub && accountTitleKey && (
        <div className="nav-account-bar">
          <Link className="nav-account-back" href={lp('/user')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15.4 4.6a1 1 0 0 1 0 1.4L9.4 12l6 6a1 1 0 1 1-1.4 1.4l-6.7-6.7a1 1 0 0 1 0-1.4l6.7-6.7a1 1 0 0 1 1.4 0z" />
            </svg>
            <span className="nav-account-title">{t(accountTitleKey)}</span>
          </Link>
        </div>
      )}

      <div className="nav-actions">
        <div
          className={`action-account-wrap${isAuthenticated ? '' : ' is-guest'}`}
          onMouseEnter={isAuthenticated ? warmAccountRoutes : undefined}
          onFocus={isAuthenticated ? warmAccountRoutes : undefined}
          onPointerDown={isAuthenticated ? warmAccountRoutes : undefined}
        >
          <Link
            className={`action action-account${isAuthenticated ? '' : ' action-account--guest'}`}
            href={lp('/user')}
            aria-label={t('nav.accountAria')}
            onClick={handleAccountClick}
          >
            <UserAvatar
              className="avatar"
              name={isAuthenticated ? displayName : t('nav.guest')}
              picture={isAuthenticated ? picture : null}
            />
            <span className="account-text">
              {isAuthenticated ? (
                <>
                  <span className="hi">
                    {t('nav.hello')}
                    <b>{displayName}</b>
                  </span>
                  <span className="sub">{t('nav.ordersAccount')}</span>
                </>
              ) : (
                <>
                  <span className="hi hi--guest-title">{t('nav.justSignIn')}</span>
                  <span className="sub sub--guest">
                    <span>{t('nav.noPassword')}</span>
                    <span>{t('nav.noRegistration')}</span>
                  </span>
                </>
              )}
            </span>
          </Link>

          {isAuthenticated ? (
          <div className="account-dropdown">
            <div className="dropdown-card">
              <div className="dropdown-header">
                <UserAvatar
                  className="dropdown-avatar"
                  name={displayName}
                  picture={picture}
                  size={40}
                />
                <div className="dropdown-user-meta">
                  <span className="dropdown-name">{displayName}</span>
                  {email && <span className="dropdown-email">{email}</span>}
                </div>
              </div>
              <div className="dropdown-divider" />
              <div className="dropdown-list">
                <Link
                  className="dropdown-item"
                  href={lp('/user/orders')}
                  onPointerDown={warmAccountRoutes}
                >
                  <span>{t('nav.myOrders')}</span>
                </Link>
                <Link
                  className="dropdown-item"
                  href={lp('/user/reviews')}
                  onPointerDown={warmAccountRoutes}
                >
                  <span>{t('nav.myReviews')}</span>
                </Link>
              </div>
              <div className="dropdown-divider" />
              <div className="dropdown-list">
                <a className="dropdown-item" href="#" onClick={handleSignOut}>
                  <span>{t('nav.signOut')}</span>
                </a>
              </div>
            </div>
          </div>
          ) : null}
        </div>

        <LanguageMenu />

        <Link
          className="action action-cart"
          href={lp('/cart')}
          aria-label={t('nav.cartAria')}
          onPointerDown={() => router.prefetch(lp('/cart'))}
          onMouseEnter={() => router.prefetch(lp('/cart'))}
        >
          <span className="cart-icon-wrap">
            <CartIcon />
            {/* 始终占位，避免水合后角标出现造成 CLS */}
            <span
              className={`cart-badge${!(hydrated && itemCount > 0) ? ' is-empty' : ''}`}
              aria-hidden={!(hydrated && itemCount > 0)}
            >
              {hydrated && itemCount > 0 ? (itemCount > 99 ? '99+' : itemCount) : '0'}
            </span>
          </span>
          <span
            className={`cart-total${!(hydrated && itemCount > 0) ? ' is-empty' : ''}`}
            aria-hidden={!(hydrated && itemCount > 0)}
          >
            {cartTotalLabel}
          </span>
        </Link>
      </div>
      <MobileNavDrawer open={menuOpen} onClose={closeMenu} />
      <StatusToast
        message={signInToast.message}
        className="cart-add-toast cart-add-toast--warn"
        icon={null}
      />
      </header>
    </div>
  );
}
