'use client';

import { useTranslation } from '@/i18n';
import { QTY_MAX, QTY_PICK_MIN } from '@/lib/cart/quantity';

interface QuantityStepperProps {
  quantity: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

/** 加减数量，不用下拉 */
export function QuantityStepper({
  quantity,
  onChange,
  min = QTY_PICK_MIN,
  max = QTY_MAX,
  className = '',
  disabled = false,
  ariaLabel,
}: QuantityStepperProps) {
  const { t } = useTranslation();
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const value = disabled ? lo : Math.min(Math.max(quantity, lo), hi);
  const label = ariaLabel ?? t('quickAdd.quantity');

  return (
    <div
      className={`qty-stepper${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className="qty-stepper-btn"
        aria-label="-"
        disabled={disabled || value <= lo}
        onClick={() => onChange(Math.max(lo, value - 1))}
      >
        −
      </button>
      <span className="qty-stepper-value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="qty-stepper-btn"
        aria-label="+"
        disabled={disabled || value >= hi}
        onClick={() => onChange(Math.min(hi, value + 1))}
      >
        +
      </button>
    </div>
  );
}
