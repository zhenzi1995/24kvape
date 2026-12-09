'use client';

interface PdpShippingBarProps {
  currentLabel: string;
  goalLabel: string;
  progress: number;
  barLabel: string;
}

export function PdpShippingBar({
  currentLabel,
  goalLabel,
  progress,
  barLabel,
}: PdpShippingBarProps) {
  return (
    <>
      <span className="shipping-icon">
        <svg viewBox="0 0 1024 1024">
          <path d="M640 192c35.3 0 64 28.7 64 64v64h106.7c20.2 0 39.1 9.5 51.2 25.6l76.8 102.4c8.3 11.1 12.8 24.6 12.8 38.4V704c0 35.3-28.7 64-64 64h-26.7c-13.2 47.7-56.9 82.7-108.1 82.7s-94.9-35-108.1-82.7H388.1c-13.2 47.7-56.9 82.7-108.1 82.7s-94.9-35-108.1-82.7H128c-35.3 0-64-28.7-64-64V256c0-35.3 28.7-64 64-64h512zM280 682.7c-29.5 0-53.3 23.9-53.3 53.3s23.9 53.3 53.3 53.3 53.3-23.9 53.3-53.3-23.9-53.3-53.3-53.3z m473.6 0c-29.5 0-53.3 23.9-53.3 53.3s23.9 53.3 53.3 53.3 53.3-23.9 53.3-53.3-23.9-53.3-53.3-53.3zM640 256H128v448h17.9c13.2-47.7 56.9-82.7 108.1-82.7h26c13.2-47.7 56.9-82.7 108.1-82.7h0.1c1.9 0 3.7 0.1 5.5 0.2 0.7 0 1.3 0.1 2 0.2 1.1 0.1 2.2 0.2 3.3 0.3l1.9 0.3c46.9 7.4 83.1 47.2 83.1 95.4V256z m170.7 128H704v192h170.7v-89.6L810.7 384z" />
        </svg>
      </span>
      <div className="shipping-body" suppressHydrationWarning>
        <div className="shipping-track">
          <span className="shipping-amt shipping-amt--now" suppressHydrationWarning>
            {currentLabel}
          </span>
          <div className="shipping-progress">
            <span
              className="shipping-progress-fill"
              style={{ width: `${progress}%` }}
              suppressHydrationWarning
            />
          </div>
          <span className="shipping-amt shipping-amt--goal" suppressHydrationWarning>
            {goalLabel}
          </span>
        </div>
        <p className="shipping-text" suppressHydrationWarning>
          {barLabel}
        </p>
      </div>
    </>
  );
}
