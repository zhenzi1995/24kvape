'use client';

import type { ReactNode } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { formatPrice } from '@/lib/format';
import { useFreeShippingOffer } from '@/hooks/useFreeShippingOffer';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

/** 商店顶部保障条：详情免邮/支付/订单保护 + 首页支持文案，四格排布 */
export function StoreTrustBar() {
  const { t } = useTranslation();
  const { channelSlug, languageCode } = useLocale();
  const offer = useFreeShippingOffer(channelSlug);
  const threshold = offer
    ? formatPrice(
        { amount: offer.amount, currency: offer.currency },
        '—',
        languageCode,
      )
    : '';

  const cards = [
    {
      key: 'auth',
      title: t('productDetail.protectChipAuth'),
      sub: t('tips.whySub'),
      icon: (
        <Icon>
          <path
            d="M12 3.2 19 6v5.2c0 4.4-2.9 7.8-7 9.4-4.1-1.6-7-5-7-9.4V6l7-2.8Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="m9.2 11.6 1.8 1.8 3.8-3.9"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Icon>
      ),
    },
    {
      key: 'ship',
      title: t('productDetail.protectShipTitle'),
      sub: threshold
        ? t('productDetail.freeShippingTag', { amount: threshold })
        : t('trust.shipping'),
      icon: (
        <Icon>
          <path
            d="M3 7.5h11.2V16H8.2L5.2 18.4V16H3V7.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 10.2H18l2.2 2.6V16h-1.8"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="16.6" r="1.3" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.6" cy="16.6" r="1.3" stroke="currentColor" strokeWidth="1.6" />
        </Icon>
      ),
    },
    {
      key: 'help',
      title: t('tips.support'),
      sub: t('footer.support24Title'),
      icon: (
        <Icon>
          <path
            d="M5.2 12.2a6.8 6.8 0 0 1 13.6 0"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M5.2 12.4v2.1A1.8 1.8 0 0 0 7 16.3h1.2v-4.2H7a1.8 1.8 0 0 0-1.8 1.8v-1.5Zm13.6 0v1.5A1.8 1.8 0 0 1 17 15.7h-1.2v-4.2H17a1.8 1.8 0 0 1 1.8 1.8v1.1Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M12 18.6h2.1a1.4 1.4 0 0 0 1.4-1.4v-.6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </Icon>
      ),
    },
    {
      key: 'pay',
      title: t('productDetail.secureShort'),
      sub: t('tips.privacy'),
      icon: (
        <Icon>
          <path
            d="M7 10.2V8.2a5 5 0 0 1 10 0v2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M6.2 10.2h11.6v8.2H6.2v-8.2Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </Icon>
      ),
    },
  ];

  return (
    <ul className="store-trust" aria-label={t('tips.whySub')}>
      {cards.map((card) => (
        <li key={card.key} className="store-trust-card">
          <span className="store-trust-ico">{card.icon}</span>
          <span className="store-trust-copy">
            <strong>{card.title}</strong>
            <em>{card.sub}</em>
          </span>
        </li>
      ))}
    </ul>
  );
}
