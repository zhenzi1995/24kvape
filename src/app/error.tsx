'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error('[page-error]', error);
  }, [error]);

  return (
    <div className="page-error">
      <div className="page-error-card">
        <h1>{t('common.pageError')}</h1>
        <p>{t('common.pageErrorHint')}</p>
        <div className="page-error-actions">
          <button type="button" className="page-error-btn" onClick={() => reset()}>
            {t('common.retry')}
          </button>
          <Link className="page-error-link" href="/">
            {t('common.goHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}
