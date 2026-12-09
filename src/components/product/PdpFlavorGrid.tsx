'use client';

import type { VariantOption } from '@/lib/saleor/product-detail-fields';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import { useTranslation } from '@/i18n';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { isVariantOutOfStock } from '@/lib/saleor/stock';
import { FlavorStockBadge } from '@/components/ui/FlavorSelect';

/** Paper & Tea 风格：左侧口味网格；高亮只圈图片；数量在右侧加购上方 */
export function PdpFlavorGrid({
  variants,
  selectedId,
  onSelect,
  pickedIds,
}: {
  variants: VariantOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** 已选过（有数量）的口味，切走后仍保留高亮 */
  pickedIds?: ReadonlySet<string> | string[];
}) {
  const { t } = useTranslation();
  if (variants.length === 0) return null;

  const picked =
    pickedIds instanceof Set
      ? pickedIds
      : new Set(pickedIds ?? []);

  return (
    <div className="pdp-flavor-grid-wrap" id="pdp-color">
      <p className="pdp-flavor-grid-hint">
        {t('productDetail.pickFlavorHint', { count: variants.length })}
      </p>
      <div
        className="pdp-flavor-grid"
        role="listbox"
        aria-label={t('productDetail.chooseFlavor')}
        aria-multiselectable="true"
      >
        {variants.map((opt) => {
          const active = opt.id === selectedId;
          const isPicked = picked.has(opt.id);
          const oos = isVariantOutOfStock(opt.stock);
          const name = formatFlavorLabelFull(opt.label);
          return (
            <div
              key={opt.id}
              role="option"
              aria-selected={isPicked || active}
              className={`pdp-flavor-card${active ? ' is-active' : ''}${isPicked ? ' is-picked' : ''}${oos ? ' is-oos' : ''}`}
              title={name}
            >
              <div className="pdp-flavor-card-media">
                <button
                  type="button"
                  className="pdp-flavor-card-hit"
                  onClick={() => onSelect(opt.id)}
                  aria-label={name}
                >
                  {opt.imageUrl ? (
                    <ProductFillImage
                      src={opt.imageUrl}
                      alt={opt.imageAlt ?? name}
                      width={120}
                      height={120}
                      fit="contain"
                      loading={active ? 'eager' : 'lazy'}
                    />
                  ) : (
                    <span className="pdp-flavor-card-fallback">
                      {(name || '?').slice(0, 2)}
                    </span>
                  )}
                </button>
              </div>
              <span className="pdp-flavor-card-name">{name}</span>
              <span className="pdp-flavor-card-meta">
                <FlavorStockBadge stock={opt.stock} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
