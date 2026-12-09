'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { formatCurrency } from '@/lib/locale';
import {
  readOrderSuccess,
  type OrderSuccessPayload,
} from '@/lib/cart/order-success';
import '@/styles/order-success.css';

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path d="M9.2 16.2 5.5 12.5l-1.4 1.4 5.1 5.1 10.6-10.6-1.4-1.4z" />
    </svg>
  );
}

function payMethodLabel(
  method: string | undefined,
  t: (key: string) => string,
) {
  if (method === 'bank') return t('pay.gateway.bank');
  if (method === 'cod') return t('pay.gateway.cod');
  return method || '';
}

export function OrderSuccessView() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const { languageCode } = useLocale();
  const { removeItems, hydrated } = useCart();
  const [payload, setPayload] = useState<OrderSuccessPayload | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPayload(readOrderSuccess());
    setReady(true);
  }, []);

  // 兜底：等购物车水合后再清已购行（支付页已清时为 no-op）
  useEffect(() => {
    if (!hydrated || !payload?.items?.length) return;
    removeItems(payload.items.map((item) => item.id));
  }, [hydrated, payload, removeItems]);

  if (!ready) {
    return <div className="order-success-empty">{t('checkout.creating')}</div>;
  }

  if (!payload) {
    return (
      <div className="order-success-empty">
        <h1>{t('checkout.successTitle')}</h1>
        <p>{t('checkout.emptyHint')}</p>
        <Link href={lp('/')} className="order-success-primary">
          {t('cart.continue')}
        </Link>
      </div>
    );
  }

  const account = payload.paymentData?.account;
  const isBank = payload.paymentMethod === 'bank' && account;
  const payAmount =
    payload.paymentData?.amount != null
      ? payload.paymentData.amount
      : payload.total;
  const payCurrency = payload.paymentData?.currency ?? payload.currency;

  return (
    <div className="order-success">
      <div className="order-success-hero">
        <span className="order-success-icon">
          <CheckIcon />
        </span>
        <h1>{t('checkout.successTitle')}</h1>
        <p>{t('checkout.successThanks', { number: payload.orderNumber })}</p>
      </div>

      {isBank ? (
        <section className="order-success-card order-success-bank">
          <h2>{t('checkout.bankTitle')}</h2>
          <p className="order-success-hint">
            {payload.paymentData?.instructions || t('pay.bank.hint')}
          </p>
          <dl className="order-success-dl">
            <div>
              <dt>{t('pay.bank.accountName')}</dt>
              <dd>{account.accountName}</dd>
            </div>
            <div>
              <dt>{t('pay.bank.bankName')}</dt>
              <dd>{account.bankName}</dd>
            </div>
            <div>
              <dt>{t('pay.bank.accountNumber')}</dt>
              <dd>{account.accountNumber}</dd>
            </div>
            {account.routingOrBic ? (
              <div>
                <dt>{t('pay.bank.routing')}</dt>
                <dd>{account.routingOrBic}</dd>
              </div>
            ) : null}
            <div>
              <dt>{t('pay.bank.reference')}</dt>
              <dd>{payload.paymentData?.transferReference || payload.orderNumber}</dd>
            </div>
            <div>
              <dt>{t('checkout.total')}</dt>
              <dd>{formatCurrency(payAmount, payCurrency, languageCode)}</dd>
            </div>
          </dl>
          {account.extraNote ? (
            <p className="order-success-hint">{account.extraNote}</p>
          ) : null}
        </section>
      ) : payload.paymentMethod === 'cod' ? (
        <section className="order-success-card">
          <h2>{t('checkout.paymentMethod')}</h2>
          <p className="order-success-hint">{t('pay.cod.hint')}</p>
        </section>
      ) : null}

      <section className="order-success-card">
        <h2>{t('checkout.orderInfo')}</h2>
        {payload.paymentMethod ? (
          <dl className="order-success-dl">
            <div>
              <dt>{t('order.number')}</dt>
              <dd>{payload.orderNumber}</dd>
            </div>
            <div>
              <dt>{t('checkout.paymentMethod')}</dt>
              <dd>{payMethodLabel(payload.paymentMethod, t)}</dd>
            </div>
          </dl>
        ) : null}

        {payload.items.map((item) => (
          <article key={item.id} className="order-success-item">
            <div className="order-success-thumb">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt="" />
              ) : null}
            </div>
            <div className="order-success-item-body">
              <p className="order-success-item-name">
                {item.productName || item.name}
              </p>
              <p className="order-success-item-meta">
                {item.variantName ? `${item.variantName} · ` : ''}
                {t('order.qty', { quantity: item.quantity })}
              </p>
            </div>
            <span className="order-success-item-price">
              {formatCurrency(
                item.amount * item.quantity,
                item.currency,
                languageCode,
              )}
            </span>
          </article>
        ))}

        <div className="order-success-totals">
          <div>
            <span>{t('checkout.subtotal')}</span>
            <span>
              {formatCurrency(payload.subtotal, payload.currency, languageCode)}
            </span>
          </div>
          {payload.shipping != null ? (
            <div>
              <span>{t('checkout.shipping')}</span>
              <span>
                {formatCurrency(payload.shipping, payload.currency, languageCode)}
              </span>
            </div>
          ) : null}
          <div className="is-total">
            <span>{t('checkout.total')}</span>
            <strong>
              {formatCurrency(payload.total, payload.currency, languageCode)}
            </strong>
          </div>
        </div>

        {payload.address ? (
          <p className="order-success-address">
            {payload.address.firstName} {payload.address.lastName}
            {payload.address.phone ? ` · ${payload.address.phone}` : ''}
            <br />
            {payload.address.streetAddress1}
            <br />
            {payload.address.postalCode} {payload.address.city}
            {payload.address.country ? ` ${payload.address.country}` : ''}
          </p>
        ) : null}
      </section>

      <div className="order-success-actions">
        <Link href={lp('/')} className="order-success-primary">
          {t('cart.continue')}
        </Link>
        <Link href={lp('/user/orders')} className="order-success-secondary">
          {t('checkout.viewOrders')}
        </Link>
      </div>
    </div>
  );
}
