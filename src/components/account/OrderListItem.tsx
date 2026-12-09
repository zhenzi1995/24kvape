'use client';

import Link from 'next/link';
import {
  formatOrderStatusLabel,
  isReviewableOrder,
  orderStatusClass,
  type SaleorOrder,
  type SaleorOrderLine,
} from '@/lib/saleor/account';
import { useCart } from '@/contexts/CartContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { formatCurrency } from '@/lib/locale';
import type { LanguageCode } from '@/config/store.config';
import { useTranslation } from '@/i18n';
import { openChatwoot } from '@/lib/chatwoot';
import {
  buildCartItemFromOrderLine,
  getOrderLineUnitPrice,
} from '@/lib/cart/build-cart-item';
import { BRAND } from '@/config/brand';

function formatOrderDate(iso: string, languageCode: LanguageCode): string {
  try {
    return new Intl.DateTimeFormat(languageCode === 'ja' ? 'ja-JP' : 'en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function useLineCartAction(line: SaleorOrderLine, order: SaleorOrder) {
  const { addItem } = useCart();
  const productSlug = line.variant?.product?.slug;
  const variantId = line.variant?.id;

  const handleAddToCart = () => {
    const item = buildCartItemFromOrderLine(line, order);
    if (!item) return;
    addItem(item);
  };

  return {
    productSlug,
    canBuyAgain: Boolean(productSlug && variantId),
    handleAddToCart,
  };
}

function OrderProductRow({
  order,
  line,
  languageCode,
  canReview,
  hasReviewed,
  isFirst,
  orderTotalLabel,
}: {
  order: SaleorOrder;
  line: SaleorOrderLine;
  languageCode: LanguageCode;
  canReview: boolean;
  hasReviewed: boolean;
  isFirst: boolean;
  orderTotalLabel: string;
}) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const linePrice = getOrderLineUnitPrice(line, order);
  const unitLabel = formatCurrency(
    linePrice.unitAmount,
    linePrice.currency,
    languageCode,
  );
  const { productSlug, canBuyAgain, handleAddToCart } = useLineCartAction(line, order);

  return (
    <div className="acc-order-row">
      <div className="acc-order-row-thumb">
        {line.thumbnail?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={line.thumbnail.url} alt={line.productName} loading="lazy" />
        ) : (
          <span className="acc-order-thumb-fallback" aria-hidden="true">
            📦
          </span>
        )}
      </div>

      <div className="acc-order-row-body">
        <div className="acc-order-row-top">
          <h3 className="acc-order-name">{line.productName}</h3>
          <div className="acc-order-row-price acc-order-price-mobile">
            <strong>{unitLabel}</strong>
            <span className="acc-order-row-qty">x{line.quantity}</span>
          </div>
        </div>
        {line.variantName && <p className="acc-order-variant">{line.variantName}</p>}
      </div>

      <div className="acc-order-row-price acc-order-price-desktop">
        <strong>{unitLabel}</strong>
        <span className="acc-order-row-qty">x{line.quantity}</span>
      </div>

      {isFirst ? (
        <div className="acc-order-row-pay acc-order-pay-col">
          <span className="acc-order-pay-label">{t('order.paid')}</span>
          <strong>{orderTotalLabel}</strong>
        </div>
      ) : (
        <div className="acc-order-row-pay acc-order-pay-col is-empty" aria-hidden="true" />
      )}

      <div className="acc-order-row-actions acc-order-actions-col">
        {canBuyAgain && (
          <button type="button" className="acc-order-btn-primary" onClick={handleAddToCart}>
            {t('order.buyAgain')}
          </button>
        )}
        {canReview && !hasReviewed && productSlug && (
          <Link
            className="acc-order-link-action"
            href={lp(`/products/${productSlug}#pdp-reviews`)}
          >
            {t('order.review')}
          </Link>
        )}
      </div>
    </div>
  );
}

function OrderSheetFootActions({
  order,
  canReview,
  reviewedProductIds,
}: {
  order: SaleorOrder;
  canReview: boolean;
  reviewedProductIds?: Set<string>;
}) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const { addItem } = useCart();

  const buyableLines = order.lines.filter(
    (line) => line.variant?.product?.slug && line.variant?.id,
  );

  const reviewLine = canReview
    ? order.lines.find((line) => {
        const productId = line.variant?.product?.id;
        const productSlug = line.variant?.product?.slug;
        const hasReviewed = Boolean(productId && reviewedProductIds?.has(productId));
        return productSlug && !hasReviewed;
      })
    : undefined;
  const reviewSlug = reviewLine?.variant?.product?.slug;

  if (buyableLines.length === 0 && !reviewSlug) return null;

  const handleBuyAgain = () => {
    for (const line of buyableLines) {
      const item = buildCartItemFromOrderLine(line, order);
      if (item) addItem(item);
    }
  };

  return (
    <div className="acc-order-foot-line">
      {buyableLines.length > 0 ? (
        <button type="button" className="acc-order-foot-btn is-primary" onClick={handleBuyAgain}>
          {t('order.buyAgain')}
        </button>
      ) : null}
      {reviewSlug ? (
        <Link
          className="acc-order-foot-btn is-review"
          href={lp(`/products/${reviewSlug}#pdp-reviews`)}
        >
          {t('order.review')}
        </Link>
      ) : null}
    </div>
  );
}

export function OrderListItem({
  order,
  languageCode,
  reviewedProductIds,
}: {
  order: SaleorOrder;
  languageCode: LanguageCode;
  reviewedProductIds?: Set<string>;
}) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const canReview = isReviewableOrder(order);
  const statusLabel = formatOrderStatusLabel(order, languageCode);
  const orderDate = formatOrderDate(order.created, languageCode);
  const orderTotalLabel = formatCurrency(
    order.total.gross.amount,
    order.total.gross.currency,
    languageCode,
  );

  const hasFootActions = order.lines.some((line) => {
    const productId = line.variant?.product?.id;
    const hasReviewed = Boolean(productId && reviewedProductIds?.has(productId));
    const productSlug = line.variant?.product?.slug;
    const canBuyAgain = Boolean(productSlug && line.variant?.id);
    return canBuyAgain || (canReview && !hasReviewed && productSlug);
  });

  return (
    <article className="acc-order-sheet">
      <header className="acc-order-sheet-head">
        <div className="acc-order-head-top">
          <div className="acc-order-shop">
            <span className="acc-order-shop-name">{BRAND.name}</span>
            <button
              type="button"
              className="acc-order-cs"
              aria-label={t('float.support')}
              onClick={() => openChatwoot(lp('/contact'))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
              </svg>
            </button>
          </div>
          <span className={`acc-order-head-status ${orderStatusClass(order)}`}>
            {statusLabel}
          </span>
        </div>
        <div className="acc-order-head-meta">
          <span className="acc-order-date">{orderDate}</span>
          <span className="acc-order-no">
            {t('order.number')}
            {order.number}
          </span>
        </div>
      </header>

      <div className="acc-order-sheet-body">
        {order.lines.map((line, index) => {
          const productId = line.variant?.product?.id;
          const hasReviewed = Boolean(productId && reviewedProductIds?.has(productId));

          return (
            <OrderProductRow
              key={`${order.id}-${index}`}
              order={order}
              line={line}
              languageCode={languageCode}
              canReview={canReview}
              hasReviewed={hasReviewed}
              isFirst={index === 0}
              orderTotalLabel={orderTotalLabel}
            />
          );
        })}
      </div>

      {hasFootActions && (
        <footer className="acc-order-sheet-foot">
          <div className="acc-order-foot-total">
            <span>{t('order.paid')}</span>
            <strong>{orderTotalLabel}</strong>
          </div>
          <div className="acc-order-foot-actions">
            <OrderSheetFootActions
              order={order}
              canReview={canReview}
              reviewedProductIds={reviewedProductIds}
            />
          </div>
        </footer>
      )}
    </article>
  );
}
