'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@/i18n';

interface AddToCartSuccessModalProps {
  open: boolean;
  onClose: () => void;
  variant?: 'success' | 'error';
  message?: string;
}

export function AddToCartSuccessModal({
  open,
  onClose,
  variant = 'success',
  message,
}: AddToCartSuccessModalProps) {
  const { t } = useTranslation();
  const isError = variant === 'error';
  const text =
    message ??
    (isError ? t('productDetail.outOfStockToast') : t('productDetail.addedToCart'));

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(onClose, isError ? 2500 : 2000);
    return () => window.clearTimeout(timer);
  }, [open, onClose, isError]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`cart-added-toast${isError ? ' is-error' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className={`cart-added-toast-icon${isError ? ' is-error' : ''}`} aria-hidden>
        {isError ? '!' : '✓'}
      </span>
      <span className="cart-added-toast-text">{text}</span>
    </div>,
    document.body,
  );
}
