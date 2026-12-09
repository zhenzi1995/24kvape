'use client';

import { useMemo } from 'react';
import { useTranslation } from '@/i18n';
import { QTY_MAX, QTY_PICK_MIN } from '@/lib/cart/quantity';

interface QuantitySelectProps {
  quantity: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
  selectClassName?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

/** 数量下拉，默认 1–100（结账仍按 QTY_MIN=2 起售） */
export function QuantitySelect({
  quantity,
  onChange,
  min = QTY_PICK_MIN,
  max = QTY_MAX,
  className = '',
  selectClassName = 'qty-select-native',
  disabled = false,
  ariaLabel,
}: QuantitySelectProps) {
  const { t } = useTranslation();
  const options = useMemo(() => {
    const hi = Math.max(min, max);
    const lo = Math.min(min, hi);
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }, [min, max]);

  const value = disabled ? min : Math.min(Math.max(quantity, min), max);

  return (
    <div className={`qty-select qty-select--dropdown${disabled ? ' is-disabled' : ''} ${className}`.trim()}>
      <select
        className={selectClassName}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel ?? t('quickAdd.quantity')}
        onChange={(e) => onChange(Number(e.target.value) || min)}
      >
        {options.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}
