'use client';

import { useTranslation } from '@/i18n';
import type { ChannelDeliveryEstimate } from '@/lib/saleor/channel-delivery';

interface PdpFastDeliveryBannerProps {
  estimate: ChannelDeliveryEstimate;
}

/** 购买卡顶条：Fast delivery within X–Y days */
export function PdpFastDeliveryBanner({ estimate }: PdpFastDeliveryBannerProps) {
  const { t } = useTranslation();
  const { minDays, maxDays } = estimate;
  const range =
    minDays === maxDays ? String(minDays) : `${minDays}-${maxDays}`;

  return (
    <div className="pdp-fast-delivery" role="status">
      <span className="pdp-fast-delivery-text">
        {t('productDetail.fastDeliveryWithin', { days: range })}
      </span>
      <span className="pdp-fast-delivery-badge" aria-hidden="true">
        {t('productDetail.fastDeliveryBadge')}
      </span>
    </div>
  );
}
