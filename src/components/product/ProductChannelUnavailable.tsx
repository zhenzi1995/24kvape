'use client';

import Link from 'next/link';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';

export function ProductChannelUnavailable({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();

  return (
    <div className="pdp-unavailable">
      <h1>{t('productDetail.unavailableInChannel')}</h1>
      <p>{t('productDetail.unavailableInChannelHint', { slug })}</p>
      <Link href={lp('/')} className="pdp-unavailable-link">
        {t('cart.continue')}
      </Link>
    </div>
  );
}
