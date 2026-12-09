'use client';

import { useEffect, useState } from 'react';
import type { FakeDealCampaign } from '@/lib/storefront-ops';
import {
  getFakeDealProgressPercent,
  getFakeDealRemainingMs,
} from '@/lib/catalog/fake-deals';
import { resolveFlashSaleLabel } from '@/lib/catalog/flash-sale-label';
import { useTranslation } from '@/i18n';

function formatParts(ms: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const totalHours = Math.floor(ms / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = days > 0 ? totalHours % 24 : totalHours;
  return {
    days,
    h: pad(hours),
    m: pad(Math.floor((ms % 3_600_000) / 60_000)),
    s: pad(Math.floor((ms % 60_000) / 1000)),
  };
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="deal-progress-clock">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M12 7.5v5l3 1.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DigitPair({ value }: { value: string }) {
  return <span className="deal-progress-digit">{value}</span>;
}

/** 秒杀进度条：渐变填充 + 末端时钟 + 分位倒计时 */
export function DealProgressBar({
  deal,
  productKey = '',
  compact = false,
  timerOnly = false,
}: {
  deal: FakeDealCampaign;
  productKey?: string;
  compact?: boolean;
  /** 优惠框里只放倒计时，不放进度条 */
  timerOnly?: boolean;
}) {
  const { t } = useTranslation();
  const [ms, setMs] = useState<number | null>(null);
  const [pct, setPct] = useState(40);
  const label = resolveFlashSaleLabel(deal.label, t('productDetail.flashSale'));

  useEffect(() => {
    const tick = () => {
      setMs(getFakeDealRemainingMs(deal));
      setPct(getFakeDealProgressPercent(deal, productKey));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [deal, productKey]);

  const parts = ms == null ? null : formatParts(ms);

  if (timerOnly) {
    return (
      <span className="product-ref-deal-timer" aria-live="polite">
        <span className="product-ref-deal-timer-label">{t('home.dealEnds')}</span>
        <span className="product-ref-deal-timer-clock">
          {parts?.days ? (
            <>
              <b>{parts.days}</b>
              <span>d</span>
            </>
          ) : null}
          <b>{parts?.h ?? '--'}</b>
          <span>:</span>
          <b>{parts?.m ?? '--'}</b>
          <span>:</span>
          <b>{parts?.s ?? '--'}</b>
        </span>
      </span>
    );
  }

  return (
    <div
      className={`deal-progress${compact ? ' deal-progress--compact' : ''}`}
      role="group"
      aria-label={label}
    >
      {!compact ? <span className="deal-progress-tag">{label}</span> : null}
      <div className="deal-progress-row">
        <div
          className="deal-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="deal-progress-fill" style={{ width: `${pct}%` }}>
            <span className="deal-progress-knob" aria-hidden="true">
              <ClockIcon />
            </span>
          </div>
        </div>
        <span className="deal-progress-timer" aria-live="polite">
          {parts?.days ? (
            <>
              <DigitPair value={String(parts.days)} />
              <span className="deal-progress-sep">d</span>
            </>
          ) : null}
          <DigitPair value={parts?.h ?? '--'} />
          <span className="deal-progress-colon">:</span>
          <DigitPair value={parts?.m ?? '--'} />
          <span className="deal-progress-colon">:</span>
          <DigitPair value={parts?.s ?? '--'} />
        </span>
      </div>
    </div>
  );
}
