'use client';

import type { VariantOption } from '@/lib/saleor/product-detail-fields';
import type { QuickAddProduct } from '@/lib/saleor/product-quick-add';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import { useTranslation } from '@/i18n';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { thumbImageSrc } from '@/lib/runtime/prefetch-image';
import { isVariantOutOfStock } from '@/lib/saleor/stock';
import { FlavorStockBadge } from '@/components/ui/FlavorSelect';

export interface PdpFlavorStripProps {
  variantOptions: VariantOption[];
  selectedVariantId: string;
  selectVariant: (variantId: string) => void;
  flavorPreview: VariantOption[];
  flavorMoreCount: number;
  selectedVariant: VariantOption | undefined;
  selectedFlavorLabel: string;
  quickAddSeed: QuickAddProduct;
  primeQuickAdd: (seed: QuickAddProduct) => void;
  onOpenQuickAdd: () => void;
}

export function PdpFlavorStrip({
  variantOptions,
  selectedVariantId,
  selectVariant,
  flavorPreview,
  flavorMoreCount,
  selectedVariant,
  selectedFlavorLabel,
  quickAddSeed,
  primeQuickAdd,
  onOpenQuickAdd,
}: PdpFlavorStripProps) {
  const { t } = useTranslation();

  if (variantOptions.length === 0) return null;

  return (
    <div className="pdp-color" id="pdp-color">
      <div className="color-head">
        <span className="color-label">
          <svg viewBox="0 0 1024 1024" aria-hidden="true">
            <path d="M416 128H192c-35.3 0-64 28.7-64 64v224c0 35.3 28.7 64 64 64h224c35.3 0 64-28.7 64-64V192c0-35.3-28.7-64-64-64z m416 0H608c-35.3 0-64 28.7-64 64v224c0 35.3 28.7 64 64 64h224c35.3 0 64-28.7 64-64V192c0-35.3-28.7-64-64-64zM416 544H192c-35.3 0-64 28.7-64 64v224c0 35.3 28.7 64 64 64h224c35.3 0 64-28.7 64-64V608c0-35.3-28.7-64-64-64z m416 0H608c-35.3 0-64 28.7-64 64v224c0 35.3 28.7 64 64 64h224c35.3 0 64-28.7 64-64V608c0-35.3-28.7-64-64-64z" />
          </svg>
          {t('productDetail.chooseFlavor')}
        </span>
        <span className="color-count">{variantOptions.length}</span>
        <span className="color-line" />
      </div>

      <div className="flavor-preview">
        {flavorPreview.map((option) => {
          const isActive = option.id === selectedVariantId;
          return (
            <button
              key={option.id}
              type="button"
              className={`flavor-preview-item${isActive ? ' is-active' : ''}`}
              title={formatFlavorLabelFull(option.label)}
              onClick={() => {
                selectVariant(option.id);
              }}
            >
              {option.imageUrl ? (
                <ProductFillImage
                  src={thumbImageSrc(option.imageUrl, 96)}
                  fallbackSrcs={[option.imageUrl]}
                  alt={option.imageAlt ?? option.label}
                  width={44}
                  height={44}
                  fit="cover"
                  loading={isActive ? 'eager' : 'lazy'}
                />
              ) : (
                <span className="flavor-preview-fallback">
                  {(option.label || '?').slice(0, 2)}
                </span>
              )}
            </button>
          );
        })}
        {flavorMoreCount > 0 && (
          <button
            type="button"
            className="flavor-preview-more"
            onPointerDown={() => primeQuickAdd(quickAddSeed)}
            onClick={onOpenQuickAdd}
          >
            +{flavorMoreCount}
          </button>
        )}
      </div>

      {selectedVariant && selectedFlavorLabel && (
        <button
          type="button"
          className={`flavor-preview-label${
            isVariantOutOfStock(selectedVariant.stock) ? ' is-preorder' : ''
          }`}
          title={formatFlavorLabelFull(selectedVariant.label)}
          onPointerDown={() => primeQuickAdd(quickAddSeed)}
          onClick={onOpenQuickAdd}
        >
          <span className="flavor-preview-label-text">{selectedFlavorLabel}</span>
          <FlavorStockBadge stock={selectedVariant.stock} />
        </button>
      )}
    </div>
  );
}
