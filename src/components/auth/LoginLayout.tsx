'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import '@/styles/login.css';

export function LoginLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();

  return (
    <>
      <header className="login-topbar">
        <Link href={lp('/')} className="login-topbar-logo" aria-label={t('nav.homeAria')}>
          <BrandLogo variant="login" />
        </Link>
      </header>
      {children}
    </>
  );
}

export function LoginLoading() {
  const { t } = useTranslation();

  return (
    <div className="login-loading">
      <div className="login-spinner" />
      <span>{t('auth.loading')}</span>
    </div>
  );
}
