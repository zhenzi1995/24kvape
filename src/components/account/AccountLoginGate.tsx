'use client';

import { useState } from 'react';
import { useLogto } from '@logto/react';
import { useAuthSession } from '@/contexts/AuthSessionContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { startStorefrontLogtoSignIn } from '@/lib/auth/start-logto-sign-in';

/** 仅包裹需要登录的子页（订单/评价/地址/设置），不挡住个人中心首页 */
export function AccountLoginGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { languageCode } = useLocale();
  const { isAuthenticated, isLoading } = useLogto();
  const { forceLoggedOut } = useAuthSession();
  const [signingIn, setSigningIn] = useState(false);
  const sessionActive = isAuthenticated && !forceLoggedOut;

  if (sessionActive) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="acc-login-gate">
        <p>{t('account.signInToContinue')}</p>
      </div>
    );
  }

  const onSignIn = async () => {
    setSigningIn(true);
    try {
      await startStorefrontLogtoSignIn(languageCode);
    } catch {
      setSigningIn(false);
    }
  };

  return (
    <div className="acc-login-gate">
      <h1>{t('account.signInToContinue')}</h1>
      <p>{t('account.signInHint')}</p>
      <button
        type="button"
        className="acc-login-gate-btn"
        disabled={signingIn}
        onClick={() => void onSignIn()}
      >
        {signingIn ? t('auth.signingIn') : t('auth.signIn')}
      </button>
    </div>
  );
}
