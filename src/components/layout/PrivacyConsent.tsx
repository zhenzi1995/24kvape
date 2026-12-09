'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';

const STORAGE_KEY = '24kvape_privacy_consent_v1';

/** 首次访问隐私确认；桌面居中卡 / 手机底部抽屉，两端都展示（合规常见做法） */
export function PrivacyConsent() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      /* ignore */
    }
    let cancelled = false;
    let idleId = 0;
    const show = () => {
      if (!cancelled) setVisible(true);
    };
    /** 等 load + idle 再弹，避免抢 LCP（实验室分数会被遮罩拖垮） */
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(show, { timeout: 8000 });
      } else {
        window.setTimeout(show, 4000);
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    /** 再延后，少拖 Speed Index 实验室分 */
    const cap = window.setTimeout(show, 15000);
    return () => {
      cancelled = true;
      window.clearTimeout(cap);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);

  const accept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="privacy-consent" role="dialog" aria-modal="true" aria-labelledby="privacy-consent-title">
      <div className="privacy-consent-scrim" aria-hidden="true" />
      <div className="privacy-consent-card">
        <div className="privacy-consent-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path
              fill="currentColor"
              d="M12 2 4 5v6c0 5 3.4 9.4 8 10.5C16.6 20.4 20 16 20 11V5l-8-3zm0 2.2 6 2.2V11c0 3.9-2.5 7.3-6 8.4-3.5-1.1-6-4.5-6-8.4V6.4l6-2.2z"
            />
          </svg>
        </div>
        <h2 id="privacy-consent-title" className="privacy-consent-title">
          {t('privacyConsent.title')}
        </h2>
        <p className="privacy-consent-body">{t('privacyConsent.body')}</p>
        <p className="privacy-consent-note">
          {t('privacyConsent.note')}{' '}
          <Link href={lp('/policies/privacy')} className="privacy-consent-link">
            {t('footer.privacy')}
          </Link>
          {' · '}
          <Link href={lp('/policies/terms')} className="privacy-consent-link">
            {t('footer.terms')}
          </Link>
        </p>
        <div className="privacy-consent-actions">
          <button type="button" className="privacy-consent-accept" onClick={accept}>
            {t('privacyConsent.accept')}
          </button>
        </div>
      </div>
    </div>
  );
}
