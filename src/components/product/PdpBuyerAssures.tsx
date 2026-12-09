'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';

interface PdpBuyerAssuresProps {
  freeShippingLabel: string;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

/** 加购下：免邮 / 支付 / 订单售后（含 Guaranteed · 7-day return · Secure pay） */
export function PdpBuyerAssures({ freeShippingLabel }: PdpBuyerAssuresProps) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const chips = [
    t('productDetail.taxFree'),
    t('productDetail.codShort'),
    t('productDetail.onlinePayShort'),
    t('productDetail.qualityShort'),
    t('productDetail.returnShort'),
    t('productDetail.secureShort'),
    t('productDetail.protectChipAuth'),
    t('productDetail.protectChipDelay'),
    t('productDetail.protectChipDamage'),
  ];

  return (
    <>
      <div className="pdp-buyer-assures" aria-label={t('productDetail.protectTitle')}>
        <Link
          href={lp('/policies/shipping')}
          prefetch={false}
          className="pdp-buyer-assure-row"
        >
          <span className="pdp-buyer-assure-ico" aria-hidden="true">
            <Icon>
              <path
                d="M3 7.5h11.5V16H8.2L5 18.5V16H3V7.5Zm11.5 2.2H19l2 2.8V16h-2.2"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </Icon>
          </span>
          <span className="pdp-buyer-assure-copy">
            <strong>{t('productDetail.protectShipTitle')}</strong>
            {freeShippingLabel ? (
              <em>
                {t('productDetail.freeShippingTag', { amount: freeShippingLabel })}
              </em>
            ) : null}
          </span>
          <span className="pdp-buyer-assure-chev" aria-hidden="true">
            ›
          </span>
        </Link>

        <Link
          href={lp('/policies/security')}
          prefetch={false}
          className="pdp-buyer-assure-row"
        >
          <span className="pdp-buyer-assure-ico" aria-hidden="true">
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
          </span>
          <span className="pdp-buyer-assure-copy">
            <strong>{t('productDetail.protectPayTitle')}</strong>
          </span>
          <span className="pdp-buyer-assure-chev" aria-hidden="true">
            ›
          </span>
        </Link>

        <button
          type="button"
          className="pdp-buyer-assure-row"
          onClick={() => setOpen(true)}
        >
          <span className="pdp-buyer-assure-ico" aria-hidden="true">
            <Icon>
              <path
                d="M7 4.5h7.2L17.5 8v11.5H7V4.5Zm7 0V8h3.2"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M9.2 12h5.6M9.2 15h4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </Icon>
          </span>
          <span className="pdp-buyer-assure-copy">
            <strong>{t('productDetail.protectTitle')}</strong>
            <span className="pdp-buyer-assure-chips">
              {chips.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </span>
          </span>
          <span className="pdp-buyer-assure-chev" aria-hidden="true">
            ›
          </span>
        </button>
      </div>

      {open ? (
        <div
          className="pdp-protect-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={() => setOpen(false)}
        >
          <div
            className="pdp-protect-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="pdp-protect-sheet-head">
              <h3 id={titleId}>{t('productDetail.protectTitle')}</h3>
              <button
                type="button"
                className="pdp-protect-sheet-close"
                aria-label={t('common.close')}
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </header>

            <ol className="pdp-protect-sheet-list">
              <li>
                <strong>{t('productDetail.quality')}</strong>
                <p>{t('productDetail.protectModalAuthBody')}</p>
              </li>
              <li>
                <strong>{t('productDetail.returnShort')}</strong>
                <p>{t('productDetail.protectModalReturnBody')}</p>
              </li>
              <li>
                <strong>{t('productDetail.secureShort')}</strong>
                <p>{t('productDetail.protectPayTitle')}</p>
              </li>
              <li>
                <strong>{t('productDetail.protectModalDelayTitle')}</strong>
                <p>{t('productDetail.protectModalDelayBody')}</p>
              </li>
            </ol>

            <Link
              href={lp('/policies/buyer-protection')}
              prefetch={false}
              className="pdp-protect-sheet-link"
              onClick={() => setOpen(false)}
            >
              {t('productDetail.protectModalPolicy')}
              <span aria-hidden="true">›</span>
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}
