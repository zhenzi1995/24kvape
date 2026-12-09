'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@/i18n';
import { QTY_PICK_MIN, qtyOptions as buildQtyOptions } from '@/lib/cart/quantity';

export interface GalleryLightboxItem {
  url: string;
  alt: string;
  /** 该图对应的口味名（来自 variant 图片） */
  variantLabel?: string | null;
  variantId?: string | null;
}

interface GalleryLightboxProps {
  open: boolean;
  onClose: () => void;
  items: GalleryLightboxItem[];
  initialIndex?: number;
  onVariantChange?: (variantId: string | null) => void;
  quantity: number;
  maxQuantity?: number;
  onQuantityChange: (value: number) => void;
  onAddToCart: () => void;
  quantityDisabled?: boolean;
  outOfStock?: boolean;
}

export function GalleryLightbox({
  open,
  onClose,
  items,
  initialIndex = 0,
  onVariantChange,
  quantity,
  maxQuantity = 100,
  onQuantityChange,
  onAddToCart,
  quantityDisabled = false,
  outOfStock = false,
}: GalleryLightboxProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(initialIndex);
  const [imgReady, setImgReady] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onVariantChangeRef = useRef(onVariantChange);
  const wasOpenRef = useRef(false);
  onVariantChangeRef.current = onVariantChange;
  const hasMany = items.length > 1;
  const current = items[index] ?? items[0];
  const displayVariantLabel = current?.variantLabel ?? null;
  const qtyOptions = useMemo(
    () => buildQtyOptions(QTY_PICK_MIN, Math.max(QTY_PICK_MIN, maxQuantity)),
    [maxQuantity],
  );

  const pickIndex = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, next));
      setImgReady(false);
      setIndex(clamped);
      onVariantChangeRef.current?.(items[clamped]?.variantId ?? null);
    },
    [items],
  );

  const goPrev = useCallback(() => {
    if (items.length <= 1) return;
    pickIndex(index === 0 ? items.length - 1 : index - 1);
  }, [index, items.length, pickIndex]);

  const goNext = useCallback(() => {
    if (items.length <= 1) return;
    pickIndex(index === items.length - 1 ? 0 : index + 1);
  }, [index, items.length, pickIndex]);

  // 仅在灯箱「刚打开」时同步初始索引；打开后勿随父组件 displayImage 变化而重置（否则会闪没）
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const clamped = Math.max(0, Math.min(items.length - 1, initialIndex));
      setIndex(clamped);
      setImgReady(false);
    }
    wasOpenRef.current = open;
  }, [open, initialIndex, items]);

  useEffect(() => {
    if (!open) return;
    const el = imgRef.current;
    if (el?.complete && el.naturalWidth > 0) setImgReady(true);
  }, [open, index, current.url]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, goPrev, goNext]);

  if (typeof document === 'undefined' || items.length === 0) return null;

  const handleAdd = () => {
    onAddToCart();
    onClose();
  };

  return createPortal(
    <div
      className={`gallery-lightbox${open ? ' is-open' : ''}`}
      role="presentation"
      onClick={onClose}
      aria-hidden={!open}
    >
      <button
        type="button"
        className="gallery-lightbox-close"
        onClick={onClose}
        aria-label={t('quickAdd.close')}
      >
        ×
      </button>

      <div
        className="gallery-lightbox-shell"
        role="dialog"
        aria-modal="true"
        aria-label={t('productDetail.addToCart')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gallery-lightbox-body">
          {hasMany && (
            <div className="gallery-lightbox-thumbs">
              {items.map((item, i) => (
                <button
                  key={item.url}
                  type="button"
                  className={`gallery-lightbox-thumb${i === index ? ' is-active' : ''}`}
                  aria-label={item.alt}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => pickIndex(i)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt={item.alt} loading="eager" decoding="async" />
                </button>
              ))}
            </div>
          )}

          <div className="gallery-lightbox-viewport">
            {hasMany && (
              <button
                type="button"
                className="gallery-lightbox-nav gallery-lightbox-nav--prev"
                aria-label={t('productDetail.prevPage')}
                onClick={goPrev}
              >
                ‹
              </button>
            )}

            <div className="gallery-lightbox-stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.url}
                ref={imgRef}
                src={current.url}
                alt={current.alt}
                className={`gallery-lightbox-img${imgReady ? ' is-ready' : ''}`}
                decoding="async"
                onLoad={() => setImgReady(true)}
              />

              {displayVariantLabel ? (
                <div className="gallery-lightbox-tag">
                  <span>
                    {t('productDetail.chooseFlavor')}: {displayVariantLabel}
                  </span>
                </div>
              ) : null}
            </div>

            {hasMany && (
              <button
                type="button"
                className="gallery-lightbox-nav gallery-lightbox-nav--next"
                aria-label={t('productDetail.nextPage')}
                onClick={goNext}
              >
                ›
              </button>
            )}
          </div>
        </div>

        <div className="gallery-lightbox-actions">
          <div className={`gallery-lightbox-qty gallery-lightbox-qty--select${quantityDisabled ? ' is-disabled' : ''}`}>
            <select
              className="gallery-lightbox-qty-select"
              value={
                quantityDisabled
                  ? QTY_PICK_MIN
                  : Math.min(Math.max(quantity, QTY_PICK_MIN), maxQuantity)
              }
              disabled={quantityDisabled}
              aria-label={t('quickAdd.quantity')}
              onChange={(e) =>
                onQuantityChange(Number(e.target.value) || QTY_PICK_MIN)
              }
            >
              {qtyOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className={`gallery-lightbox-add${outOfStock ? ' is-preorder' : ''}`}
            onClick={handleAdd}
            aria-label={
              outOfStock
                ? t('productDetail.preOrderCta')
                : t('productDetail.addToCart')
            }
          >
            {outOfStock
              ? t('productDetail.preOrderCta')
              : t('productDetail.addToCart')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
