'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLogto } from '@logto/react';
import { useLocale } from '@/contexts/LocaleContext';
import { storefrontSignOut } from '@/lib/auth/storefront-sign-out';
import { useLogtoUser } from '@/hooks/useLogtoUser';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';

export function SettingsPanel() {
  const { signOut, clearAllTokens } = useLogto();
  const { displayName, email } = useLogtoUser();
  const { market } = useLocale();
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const [promoEmail, setPromoEmail] = useState(true);
  const [orderNotify, setOrderNotify] = useState(true);

  const maskedEmail = email
    ? email.replace(/^(.{1}).*(@.*)$/, '$1***$2')
    : '—';

  return (
    <>
      <div className="acc-welcome">
        <h1>{t('settings.title')}</h1>
        <p>{t('settings.subtitle')}</p>
      </div>

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('settings.personalInfo')}</h2>
        </div>
        <div className="acc-settings-list">
          <div className="acc-settings-row">
            <span className="acc-settings-label">{t('settings.displayName')}</span>
            <span className="acc-settings-value">{displayName}</span>
          </div>
          <div className="acc-settings-row">
            <span className="acc-settings-label">{t('settings.loginEmail')}</span>
            <span className="acc-settings-value">{maskedEmail}</span>
          </div>
        </div>
      </div>

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('account.privacy')}</h2>
        </div>
        <div className="acc-settings-actions">
          <Link className="acc-link" href={lp('/policies/privacy')} prefetch={false}>
            {t('footer.privacy')}
          </Link>
          <Link
            className="acc-link"
            href={lp('/policies/health-privacy')}
            prefetch={false}
          >
            {t('footer.healthPrivacy')}
          </Link>
        </div>
      </div>

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('settings.notifications')}</h2>
        </div>
        <div className="acc-settings-toggles">
          <label className="acc-toggle">
            <span>{t('settings.orderNotify')}</span>
            <input
              type="checkbox"
              checked={orderNotify}
              onChange={(e) => setOrderNotify(e.target.checked)}
            />
          </label>
          <label className="acc-toggle">
            <span>{t('settings.promoEmail')}</span>
            <input
              type="checkbox"
              checked={promoEmail}
              onChange={(e) => setPromoEmail(e.target.checked)}
            />
          </label>
        </div>
        <p className="acc-settings-hint">{t('settings.notifyHint')}</p>
      </div>

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('settings.security')}</h2>
        </div>
        <div className="acc-settings-actions">
          <button
            type="button"
            className="acc-btn-danger"
            onClick={() => void storefrontSignOut(signOut, clearAllTokens, market)}
          >
            {t('account.logout')}
          </button>
        </div>
      </div>
    </>
  );
}
