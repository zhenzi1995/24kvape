'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import type { QuickAddPreview } from '@/contexts/QuickAddContext';
import { formatPrice } from '@/lib/format';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import { buildCartItemFromVariant } from '@/lib/cart/build-cart-item';
import { getProductBg, getProductEmoji } from '@/lib/catalog/mock-products';
import {
  getCachedQuickAdd,
  prefetchQuickAdd,
  preloadQuickAddImages,
  refreshQuickAdd,
} from '@/lib/cart/quick-add-cache';
import type {
  QuickAddOption,
  QuickAddProduct,
} from '@/lib/saleor/product-quick-add';
import { useTranslation } from '@/i18n';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { QuantitySelect } from '@/components/product/QuantitySelect';
import { FlavorStockBadge } from '@/components/ui/FlavorSelect';
import { clampQuantity, QTY_MAX, QTY_PICK_MIN } from '@/lib/cart/quantity';
import '@/styles/quick-add.css';

interface QuickAddModalProps {
  slug: string | null;
  preview: QuickAddPreview | null;
  /** 打开瞬间已有缓存时直接渲染，避免骨架屏 */
  initialProduct?: QuickAddProduct | null;
  onClose: () => void;
}

/** 单规格组且选项 >1：多口味可同时选数量 */
function isMultiFlavorProduct(product: QuickAddProduct): boolean {
  return (
    product.optionGroups.length === 1 &&
    (product.optionGroups[0]?.options.length ?? 0) > 1
  );
}

function buildInitialFocus(product: QuickAddProduct): string | null {
  const group = product.optionGroups[0];
  if (!group?.options.length) return null;
  return group.options[0]?.id ?? null;
}

export function QuickAddModal({ slug, preview, initialProduct = null, onClose }: QuickAddModalProps) {
  const { addItem } = useCart();
  const { t } = useTranslation();
  const [addedToCart, setAddedToCart] = useState(false);
  const [product, setProduct] = useState<QuickAddProduct | null>(() =>
    slug ? (initialProduct ?? getCachedQuickAdd(slug)) : null,
  );
  const [loading, setLoading] = useState(() =>
    slug ? !(initialProduct ?? getCachedQuickAdd(slug)) : false,
  );
  const [error, setError] = useState<string | null>(null);
  /** 多口味：optionId → 数量 */
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  /** 预览图 / 底部数量跟随当前聚焦口味 */
  const [focusId, setFocusId] = useState<string | null>(() => {
    const seed = slug ? (initialProduct ?? getCachedQuickAdd(slug)) : null;
    return seed && isMultiFlavorProduct(seed) ? buildInitialFocus(seed) : null;
  });
  /** 非多口味：单选 + 底部数量 */
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const seed = slug ? (initialProduct ?? getCachedQuickAdd(slug)) : null;
    if (!seed || isMultiFlavorProduct(seed)) return {};
    const initial: Record<string, string> = {};
    for (const group of seed.optionGroups) {
      const first = group.options[0];
      if (first) initial[group.slug] = first.id;
    }
    return initial;
  });
  const [quantity, setQuantity] = useState(QTY_PICK_MIN);

  useEffect(() => {
    if (!slug) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('quick-add-open');
    const hideStyle = document.createElement('style');
    hideStyle.id = 'hide-chatwoot-quick-add';
    hideStyle.textContent =
      '.woot-widget-holder, .woot--bubble-holder, #cw-widget-holder { display: none !important; visibility: hidden !important; pointer-events: none !important; }';
    document.head.appendChild(hideStyle);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('quick-add-open');
      document.getElementById('hide-chatwoot-quick-add')?.remove();
    };
  }, [slug]);

  useEffect(() => {
    if (preview?.thumbnail) {
      preloadQuickAddImages({ thumbnail: preview.thumbnail });
    }
  }, [preview?.thumbnail]);

  const resetLocalState = useCallback((data: QuickAddProduct | null) => {
    setQuantities({});
    setQuantity(QTY_PICK_MIN);
    setAddedToCart(false);
    if (!data) {
      setSelected({});
      setFocusId(null);
      return;
    }
    if (isMultiFlavorProduct(data)) {
      setSelected({});
      setFocusId(buildInitialFocus(data));
    } else {
      const initial: Record<string, string> = {};
      for (const group of data.optionGroups) {
        const first = group.options[0];
        if (first) initial[group.slug] = first.id;
      }
      setSelected(initial);
      setFocusId(null);
    }
  }, []);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      setError(null);
      resetLocalState(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const cached = initialProduct ?? getCachedQuickAdd(slug);
    if (cached) {
      setProduct(cached);
      resetLocalState(cached);
      setLoading(false);
      setError(null);
      // 后台刷新仓存，有更新再悄悄替换
      void refreshQuickAdd(slug).then((data) => {
        if (cancelled || !data) return;
        setProduct(data);
      });
      return;
    }

    setLoading(true);
    setError(null);

    void prefetchQuickAdd(slug).then((data) => {
      if (cancelled) return;
      if (!data) {
        setError(t('quickAdd.loadError'));
        setProduct(null);
        setLoading(false);
        return;
      }
      setProduct(data);
      resetLocalState(data);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [slug, t, resetLocalState, initialProduct]);

  useEffect(() => {
    if (product) preloadQuickAddImages(product);
  }, [product]);

  const multiMode = Boolean(product && isMultiFlavorProduct(product));
  const flavorOptions: QuickAddOption[] = useMemo(
    () => (multiMode ? (product?.optionGroups[0]?.options ?? []) : []),
    [multiMode, product],
  );

  const displayName = product?.name ?? preview?.name ?? '';
  const displayId = product?.id ?? preview?.id ?? slug ?? '';
  const displayPrice = product?.price ?? preview?.price ?? null;
  const fallbackThumb = product?.thumbnail ?? preview?.thumbnail ?? null;

  const focusedOption = useMemo(() => {
    if (multiMode) {
      return (
        flavorOptions.find((o) => o.id === focusId) ??
        flavorOptions.find((o) => (quantities[o.id] ?? 0) > 0) ??
        flavorOptions[0] ??
        null
      );
    }
    if (!product) return null;
    const opts = product.optionGroups
      .map((group) => group.options.find((o) => o.id === selected[group.slug]))
      .filter(Boolean) as QuickAddOption[];
    return opts.find((o) => o.variantId) ?? opts[opts.length - 1] ?? null;
  }, [multiMode, flavorOptions, focusId, quantities, product, selected]);

  const displayThumb = focusedOption?.imageUrl ?? fallbackThumb;
  const activePrice = focusedOption?.price ?? product?.price ?? displayPrice;

  const selectedLines = useMemo(() => {
    if (!product || !multiMode) return [];
    return flavorOptions
      .map((option) => ({
        option,
        quantity: quantities[option.id] ?? 0,
      }))
      .filter((row) => row.quantity > 0);
  }, [product, multiMode, flavorOptions, quantities]);

  const totalQty = useMemo(() => {
    if (multiMode) {
      return selectedLines.reduce((sum, row) => sum + row.quantity, 0);
    }
    return quantity;
  }, [multiMode, selectedLines, quantity]);

  const hasPresale = useMemo(() => {
    if (multiMode) {
      // 仅当已选口味里有缺货时提示，有货的不提示
      return selectedLines.some(({ option }) => Boolean(option.outOfStock));
    }
    return Boolean(focusedOption?.outOfStock);
  }, [multiMode, selectedLines, focusedOption]);

  const lineTotal = useMemo(() => {
    if (multiMode) {
      if (selectedLines.length === 0) return null;
      const currency =
        selectedLines[0]?.option.price.currency ??
        product?.price.currency ??
        'EUR';
      const amount = selectedLines.reduce(
        (sum, row) => sum + row.option.price.amount * row.quantity,
        0,
      );
      return { amount, currency };
    }
    if (!activePrice) return null;
    return {
      amount: activePrice.amount * quantity,
      currency: activePrice.currency,
    };
  }, [multiMode, selectedLines, product?.price.currency, activePrice, quantity]);

  const lineCompareTotal = useMemo(() => {
    if (!product?.compareAtPrice) return null;
    return {
      amount: product.compareAtPrice.amount * Math.max(totalQty, 1),
      currency: product.compareAtPrice.currency,
    };
  }, [product?.compareAtPrice, totalQty]);

  const applyOptionQuantity = useCallback((optionId: string, next: number) => {
    setFocusId(optionId);
    if (next <= 0) {
      setQuantities((prev) => {
        const copy = { ...prev };
        delete copy[optionId];
        return copy;
      });
      return;
    }
    setQuantities((prev) => ({ ...prev, [optionId]: clampQuantity(next) }));
  }, []);

  /** 点选：未选→选中；已选且聚焦→取消；已选未聚焦→切换聚焦 */
  const pickOption = useCallback(
    (optionId: string) => {
      setAddedToCart(false);
      const qty = quantities[optionId] ?? 0;
      if (qty <= 0) {
        setQuantities((prev) => ({ ...prev, [optionId]: QTY_PICK_MIN }));
        setFocusId(optionId);
        return;
      }
      if (focusId === optionId) {
        const next = { ...quantities };
        delete next[optionId];
        setQuantities(next);
        setFocusId(Object.keys(next)[0] ?? null);
        return;
      }
      setFocusId(optionId);
    },
    [quantities, focusId],
  );

  const applyQuantity = useCallback((next: number) => {
    setQuantity(clampQuantity(next));
  }, []);

  const focusedMultiQty = multiMode && focusId ? quantities[focusId] ?? 0 : 0;
  const focusedMultiLabel =
    multiMode && focusedOption
      ? formatFlavorLabelFull(focusedOption.label)
      : '';

  const handleFocusedMultiQty = (next: number) => {
    if (!focusId) return;
    applyOptionQuantity(focusId, next);
  };

  const handleAddToCart = () => {
    if (!product) return;

    if (multiMode) {
      if (selectedLines.length === 0) return;
      for (const { option, quantity: qty } of selectedLines) {
        addItem({
          ...buildCartItemFromVariant({
            productId: product.id,
            slug: product.slug,
            productName: product.name,
            variantId: option.variantId,
            variantLabel: option.label,
            amount: option.price.amount,
            currency: option.price.currency,
            quantity: qty,
            imageUrl: option.imageUrl ?? product.thumbnail,
            emoji: getProductEmoji(product.id),
            bg: getProductBg(product.id),
            presale: Boolean(option.outOfStock),
            sourceChannel: product.sourceChannel,
          }),
          silent: true,
        });
      }
      setQuantities({});
      setAddedToCart(true);
      window.setTimeout(() => {
        setAddedToCart(false);
        onClose();
      }, 700);
      return;
    }

    if (!activePrice || !focusedOption) return;
    const labels = product.optionGroups
      .map((group) => {
        const id = selected[group.slug];
        return group.options.find((o) => o.id === id)?.label;
      })
      .filter(Boolean);
    addItem({
      ...buildCartItemFromVariant({
        productId: product.id,
        slug: product.slug,
        productName: product.name,
        variantId: focusedOption.variantId,
        variantLabel: labels.join(' · ') || focusedOption.label,
        amount: activePrice.amount,
        currency: activePrice.currency,
        quantity,
        imageUrl: displayThumb ?? product.thumbnail,
        emoji: getProductEmoji(product.id),
        bg: getProductBg(product.id),
        presale: Boolean(focusedOption.outOfStock),
        sourceChannel: product.sourceChannel,
      }),
      silent: true,
    });
    setAddedToCart(true);
    window.setTimeout(() => {
      setAddedToCart(false);
      onClose();
    }, 700);
  };

  if (!slug) return null;

  const showSkeleton = loading && !product;
  const canSubmit = multiMode ? selectedLines.length > 0 : Boolean(product);

  return (
    <div className="quick-add-overlay" role="presentation" onClick={onClose}>
      <div
        className="quick-add-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={t('quickAdd.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="quick-add-close"
          onClick={onClose}
          aria-label={t('quickAdd.close')}
        >
          ×
        </button>

        {error && (
          <div className="quick-add-error">
            <p>{error}</p>
            <button type="button" onClick={onClose}>
              {t('quickAdd.close')}
            </button>
          </div>
        )}

        {!error && (product || preview || showSkeleton) && (
          <div className={`quick-add-body${showSkeleton ? ' is-loading' : ''}`}>
            <div className="quick-add-media">
              <div
                className="quick-add-img"
                style={{ background: getProductBg(displayId) }}
              >
                {displayThumb ? (
                  <ProductFillImage
                    src={displayThumb}
                    alt={displayName}
                    fit="contain"
                    priority
                  />
                ) : (
                  <span>{getProductEmoji(displayId)}</span>
                )}
              </div>
            </div>

            <div className="quick-add-panel">
              <div className="quick-add-panel-scroll">
                <h2 className="quick-add-title">{displayName}</h2>

                {hasPresale ? (
                  <p className="quick-add-presale">{t('productDetail.presaleHint')}</p>
                ) : null}

                {product && (
                  <div className="quick-add-stats">
                    {product.deliveryTag && (
                      <span className="quick-add-tag">{product.deliveryTag}</span>
                    )}
                  </div>
                )}

                <div className="quick-add-price-row">
                  <strong>{formatPrice(activePrice)}</strong>
                  {product?.compareAtPrice && (
                    <span className="quick-add-old">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                  )}
                </div>

                {showSkeleton && (
                  <div className="quick-add-skeleton" aria-hidden="true">
                    <div className="quick-add-skeleton-line" />
                    <div className="quick-add-skeleton-options" />
                  </div>
                )}

                {product && multiMode && (
                  <div className="quick-add-group">
                    <div className="quick-add-options">
                      {flavorOptions.map((option) => {
                        const qty = quantities[option.id] ?? 0;
                        const selectedChip = qty > 0;
                        const isFocus = focusId === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`quick-add-option${selectedChip ? ' is-active' : ''}${
                              isFocus && selectedChip ? ' is-focus' : ''
                            }${option.outOfStock ? ' is-presale' : ''}`}
                            onClick={() => pickOption(option.id)}
                          >
                            {selectedChip ? (
                              <span className="quick-add-qty-badge" aria-hidden="true">
                                {qty}
                              </span>
                            ) : null}
                            <span
                              className="quick-add-option-label"
                              title={formatFlavorLabelFull(option.label)}
                            >
                              {formatFlavorLabelFull(option.label)}
                            </span>
                            <FlavorStockBadge stock={option.stock} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {product &&
                  !multiMode &&
                  product.optionGroups.map((group) => (
                    <div key={group.slug} className="quick-add-group">
                      <div className="quick-add-options">
                        {group.options.map((option) => {
                          const isActive = selected[group.slug] === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              className={`quick-add-option${isActive ? ' is-active' : ''}${
                                option.outOfStock ? ' is-presale' : ''
                              }`}
                              onClick={() => {
                                setSelected((prev) => ({
                                  ...prev,
                                  [group.slug]: option.id,
                                }));
                                setAddedToCart(false);
                              }}
                            >
                              <span
                                className="quick-add-option-label"
                                title={formatFlavorLabelFull(option.label)}
                              >
                                {formatFlavorLabelFull(option.label)}
                              </span>
                              <FlavorStockBadge stock={option.stock} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>

              {product && (
                <div className="quick-add-panel-footer">
                  <div className="quick-add-footer-price">
                    <strong>
                      {formatPrice(
                        multiMode && selectedLines.length === 0
                          ? activePrice
                          : lineTotal,
                      )}
                    </strong>
                    {lineCompareTotal && totalQty > 0 && (
                      <span className="quick-add-old">
                        {formatPrice(lineCompareTotal)}
                      </span>
                    )}
                    {multiMode && totalQty > 0 ? (
                      <span className="quick-add-selected-count">
                        {t('quickAdd.selectedCount', { count: totalQty })}
                      </span>
                    ) : null}
                  </div>
                  {addedToCart ? (
                    <p className="quick-add-keep-hint">{t('quickAdd.added')}</p>
                  ) : null}
                  <div className="quick-add-footer-actions">
                    {multiMode ? (
                      <div
                        className={`quick-add-qty quick-add-qty--select${focusedMultiQty <= 0 ? ' is-disabled' : ''}`}
                      >
                        <span className="quick-add-qty-label" title={focusedMultiLabel}>
                          {focusedMultiQty > 0
                            ? focusedMultiLabel
                            : t('quickAdd.quantity')}
                        </span>
                        <QuantitySelect
                          className="quick-add-qty-select-wrap"
                          selectClassName="quick-add-qty-select"
                          quantity={focusedMultiQty}
                          min={0}
                          max={QTY_MAX}
                          disabled={!focusId}
                          onChange={(next) => {
                            if (!focusId) return;
                            if (focusedMultiQty <= 0 && next > 0) {
                              pickOption(focusId);
                            }
                            handleFocusedMultiQty(next);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="quick-add-qty quick-add-qty--select">
                        <span className="quick-add-qty-label">
                          {t('quickAdd.quantity')}
                        </span>
                        <QuantitySelect
                          className="quick-add-qty-select-wrap"
                          selectClassName="quick-add-qty-select"
                          quantity={quantity}
                          min={QTY_PICK_MIN}
                          max={QTY_MAX}
                          onChange={applyQuantity}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      className={`quick-add-submit quick-add-submit--cart${
                        addedToCart ? ' is-success' : ''
                      }`}
                      onClick={handleAddToCart}
                      disabled={addedToCart || !canSubmit}
                    >
                      {addedToCart
                        ? t('quickAdd.added')
                        : hasPresale
                          ? t('productDetail.preOrderCta')
                          : t('productDetail.addToCart')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
