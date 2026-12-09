'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLogto } from '@logto/react';
import { storefrontSignOut } from '@/lib/auth/storefront-sign-out';
import { startStorefrontLogtoSignIn } from '@/lib/auth/start-logto-sign-in';
import { useLogtoUser } from '@/hooks/useLogtoUser';
import { UserAvatar } from '@/components/user/UserAvatar';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthSession } from '@/contexts/AuthSessionContext';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { ACCOUNT_MENU_ITEMS } from '@/components/account/account-menu';
import { AccountMenuIcon } from '@/components/account/AccountMenuIcon';

export function AccountSidebar() {
  const pathname = usePathname();
  const innerPath = stripMarketPrefix(pathname ?? '/');
  const { signOut, clearAllTokens, isAuthenticated } = useLogto();
  const { forceLoggedOut } = useAuthSession();
  const { displayName, email, picture } = useLogtoUser();
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const { market, languageCode } = useLocale();
  const [signingIn, setSigningIn] = useState(false);
  const sessionActive = isAuthenticated && !forceLoggedOut;

  const maskedEmail = email
    ? email.replace(/^(.{1}).*(@.*)$/, '$1***$2')
    : '';

  const onSignIn = async () => {
    setSigningIn(true);
    try {
      await startStorefrontLogtoSignIn(languageCode);
    } catch {
      setSigningIn(false);
    }
  };

  return (
    <aside className="account-side">
      {sessionActive ? (
        <div className="acc-user">
          <div className="acc-user-top">
            <UserAvatar className="acc-avatar" name={displayName} picture={picture} size={56} />
            <div className="acc-user-info">
              <span className="acc-user-name">{displayName}</span>
              {maskedEmail && <span className="acc-user-id">{maskedEmail}</span>}
            </div>
            <Link
              className="acc-user-settings"
              href={lp('/user/settings')}
              aria-label={t('account.settings')}
            >
              <AccountMenuIcon name="settings" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="acc-user acc-user--guest">
          <div className="acc-user-top">
            <UserAvatar className="acc-avatar" name={t('nav.guest')} picture={null} size={56} />
            <div className="acc-user-info">
              <span className="acc-user-name">{t('account.guestHello')}</span>
              <span className="acc-user-id">{t('account.signInHint')}</span>
            </div>
            <button
              type="button"
              className="acc-user-login-btn"
              onClick={() => void onSignIn()}
              disabled={signingIn}
            >
              {signingIn ? '…' : t('nav.pleaseLogin')}
            </button>
          </div>
        </div>
      )}

      <nav className="acc-nav">
        {ACCOUNT_MENU_ITEMS.map((item) => (
          <Link
            key={item.labelKey}
            className={`acc-nav-link${item.isActive(innerPath) ? ' is-active' : ''}`}
            href={lp(item.href)}
          >
            <span className="acc-nav-ico" aria-hidden="true">
              <AccountMenuIcon name={item.icon} />
            </span>
            <span className="acc-nav-text">{t(item.labelKey)}</span>
          </Link>
        ))}
        {sessionActive ? (
          <button
            type="button"
            className="acc-nav-link acc-nav-link--logout"
            onClick={() => void storefrontSignOut(signOut, clearAllTokens, market)}
          >
            <span className="acc-nav-ico" aria-hidden="true">
              <AccountMenuIcon name="logout" />
            </span>
            <span className="acc-nav-text">{t('account.logout')}</span>
          </button>
        ) : null}
      </nav>
    </aside>
  );
}
