'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { isVariantOutOfStock } from '@/lib/saleor/stock';
import { useTranslation } from '@/i18n';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import '@/styles/flavor-select.css';

export type FlavorSelectOption = {
  id: string;
  label: string;
  stock?: number | null;
};

/** 有库存 / 预约：仅在拿到真实库存数字时展示，避免未知时误报「有货」 */
export function FlavorStockBadge({
  stock,
  outOfStock,
}: {
  /** 优先：渠道仓 / Saleor 可用库存 */
  stock?: number | null;
  /** 兼容旧调用；无 stock 时才用 */
  outOfStock?: boolean;
}) {
  const { t } = useTranslation();
  const known = stock !== undefined && stock !== null;
  if (!known && outOfStock === undefined) return null;
  const oos = known ? stock < 1 : Boolean(outOfStock);
  return (
    <span
      className={`flavor-stock-badge${oos ? ' is-preorder' : ' is-instock'}`}
    >
      {oos ? t('stock.badge.preOrder') : t('stock.badge.inStock')}
    </span>
  );
}

interface FlavorSelectProps {
  options: FlavorSelectOption[];
  value: string;
  onChange: (id: string) => void;
  /** 无障碍标签 */
  label?: string;
  className?: string;
}

type MenuBox = { top: number; left: number; width: number };

/** 口味下拉：每项右侧显示「有货 / 预购」徽章（原生 select 无法着色） */
export function FlavorSelect({
  options,
  value,
  onChange,
  label,
  className = '',
}: FlavorSelectProps) {
  const { t } = useTranslation();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [menuBox, setMenuBox] = useState<MenuBox | null>(null);
  const isStoreCard = className.includes('store-card-flavor-select');

  const selected =
    options.find((o) => o.id === value) ?? options[0] ?? null;

  const useViewportMenu =
    open && isStoreCard && menuBox != null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !isStoreCard) {
      setMenuBox(null);
      return;
    }

    const place = () => {
      const trigger = rootRef.current?.querySelector(
        '.flavor-select-trigger',
      ) as HTMLElement | null;
      if (!trigger) return;
      const mobile = window.matchMedia('(max-width: 900px)').matches;
      if (!mobile) {
        setMenuBox(null);
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const gutter = 12;
      const width = Math.max(0, window.innerWidth - gutter * 2);
      setMenuBox({
        top: Math.round(rect.bottom + 4),
        left: gutter,
        width,
      });
    };

    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, isStoreCard]);

  if (options.length === 0) return null;

  const measureViewportMenu = (): MenuBox | null => {
    if (!isStoreCard || typeof window === 'undefined') return null;
    if (!window.matchMedia('(max-width: 900px)').matches) return null;
    const trigger = rootRef.current?.querySelector(
      '.flavor-select-trigger',
    ) as HTMLElement | null;
    if (!trigger) return null;
    const rect = trigger.getBoundingClientRect();
    const gutter = 12;
    return {
      top: Math.round(rect.bottom + 4),
      left: gutter,
      width: Math.max(0, window.innerWidth - gutter * 2),
    };
  };

  const menuStyle: CSSProperties | undefined = useViewportMenu
    ? {
        position: 'fixed',
        top: menuBox.top,
        left: menuBox.left,
        width: menuBox.width,
        right: 'auto',
        zIndex: 1400,
        maxHeight: 'min(50vh, 360px)',
      }
    : undefined;

  const menu = open ? (
    <ul
      ref={menuRef}
      id={listId}
      className={`flavor-select-menu${useViewportMenu ? ' flavor-select-menu--viewport' : ''}`}
      role="listbox"
      aria-label={label ?? t('store.chooseFlavor')}
      style={menuStyle}
    >
      {options.map((opt) => {
        const oos = isVariantOutOfStock(opt.stock);
        const active = opt.id === selected?.id;
        return (
          <li key={opt.id} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={active}
              className={`flavor-select-option${active ? ' is-active' : ''}${oos ? ' is-preorder' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange(opt.id);
                setOpen(false);
              }}
            >
              <span
                className="flavor-select-option-name"
                title={formatFlavorLabelFull(opt.label)}
              >
                {formatFlavorLabelFull(opt.label)}
              </span>
              <FlavorStockBadge stock={opt.stock} />
            </button>
          </li>
        );
      })}
    </ul>
  ) : null;

  return (
    <div
      ref={rootRef}
      className={`flavor-select${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
    >
      {label ? <span className="sr-only">{label}</span> : null}
      <button
        type="button"
        className="flavor-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (open) {
            setOpen(false);
            setMenuBox(null);
            return;
          }
          setMenuBox(measureViewportMenu());
          setOpen(true);
        }}
      >
        <span className="flavor-select-name" title={selected?.label}>
          {formatFlavorLabelFull(selected?.label ?? t('store.chooseFlavor'))}
        </span>
        <FlavorStockBadge stock={selected?.stock} />
        <span className="flavor-select-caret" aria-hidden="true" />
      </button>

      {useViewportMenu && typeof document !== 'undefined'
        ? createPortal(menu, document.body)
        : menu}
    </div>
  );
}
