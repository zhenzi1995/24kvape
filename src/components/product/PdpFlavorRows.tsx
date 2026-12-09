'use client';

import type { VariantOption } from '@/lib/saleor/product-detail-fields';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { thumbImageSrc } from '@/lib/runtime/prefetch-image';
import { isVariantOutOfStock, variantMaxQuantity } from '@/lib/saleor/stock';
import { FlavorStockBadge } from '@/components/ui/FlavorSelect';
import { QuantitySelect } from '@/components/product/QuantitySelect';
import { QTY_PICK_MIN } from '@/lib/cart/quantity';
import { useTranslation } from '@/i18n';

/** 手机详情：每行数量；点行选中（不滚图，避免跳动） */
export function PdpFlavorRows({
  variants,
  selectedId,
  quantities,
  onSelect,
  onQuantityChange,
}: {
  variants: VariantOption[];
  selectedId?: string;
  quantities: Record<string, number>;
  onSelect?: (variantId: string) => void;
  onQuantityChange: (variantId: string, quantity: number) => void;
}) {
  const { t } = useTranslation();

  if (variants.length === 0) return null;

  return (
    <div className="pdp-flavor-rows" id="pdp-flavors">
      {variants.map((opt) => {
        const oos = isVariantOutOfStock(opt.stock);
        const name = formatFlavorLabelFull(opt.label);
        const selected = selectedId === opt.id;
        const max = variantMaxQuantity(opt.stock);
        const qty = quantities[opt.id] ?? QTY_PICK_MIN;
        return (
          <div
            className={`pdp-flavor-row${oos ? ' is-oos' : ''}${selected ? ' is-selected' : ''}`}
            key={opt.id}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            onClick={() => onSelect?.(opt.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect?.(opt.id);
              }
            }}
          >
            <span className="pdp-flavor-row-thumb">
              {opt.imageUrl ? (
                <ProductFillImage
                  src={thumbImageSrc(opt.imageUrl, 96)}
                  fallbackSrcs={[opt.imageUrl]}
                  alt=""
                  width={52}
                  height={52}
                  fit="cover"
                />
              ) : (
                <span className="pdp-flavor-row-fallback">
                  {(name || '?').slice(0, 1)}
                </span>
              )}
            </span>
            <span className="pdp-flavor-row-main">
              <span className="pdp-flavor-row-name">{name}</span>
              <span className="pdp-flavor-row-stock">
                <FlavorStockBadge stock={opt.stock} />
              </span>
            </span>
            <div
              className="pdp-flavor-row-qty"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <QuantitySelect
                quantity={qty}
                onChange={(next) => onQuantityChange(opt.id, next)}
                min={QTY_PICK_MIN}
                max={max}
                className="pdp-flavor-row-qty-select"
                ariaLabel={`${name} ${t('quickAdd.quantity')}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
