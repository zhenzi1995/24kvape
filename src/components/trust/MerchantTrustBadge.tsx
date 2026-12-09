'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/contexts/LocaleContext';
import {
  fetchContentPage,
  fetchContentStats,
  getContentSite,
  isContentEngineEnabled,
  type ContentStats,
} from '@/lib/content/client';
import {
  MERCHANT_PROFILE,
  merchantProfileFromData,
  type MerchantProfile,
} from '@/config/merchant';
import { MerchantTrustCard, type TrustReview } from '@/components/trust/MerchantTrustCard';

function toReview(entry: {
  id: string;
  data: Record<string, unknown>;
  author?: { name?: string | null } | null;
  productSku?: string | null;
}): TrustReview {
  return {
    id: entry.id,
    name: entry.author?.name || 'Customer',
    stars: Math.min(5, Math.max(0, (Number(entry.data.rating) || 0) / 2)),
    text: String(entry.data.content ?? ''),
    productName: entry.productSku || undefined,
  };
}

export function MerchantTrustBadge() {
  const { channelSlug, market } = useLocale();
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<ContentStats | null>(null);
  const [reviews, setReviews] = useState<TrustReview[]>([]);
  const [profile, setProfile] = useState<MerchantProfile>(MERCHANT_PROFILE);
  const site = getContentSite();

  useEffect(() => {
    if (!isContentEngineEnabled()) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const [statsResult, reviewPage, profilePage] = await Promise.all([
            fetchContentStats('product_review', { channel: channelSlug }),
            fetchContentPage('product_review', { channel: channelSlug, pageSize: 3 }),
            fetchContentPage('merchant_profile', { pageSize: 1 }),
          ]);
          if (cancelled) return;
          setStats(statsResult?.stats ?? null);
          setReviews(reviewPage?.entries?.map(toReview) ?? []);
          const data = profilePage?.entries?.[0]?.data;
          if (data) setProfile(merchantProfileFromData(data));
        } catch {
          // 静默降级；徽章仍可用
        }
      })();
    }, 1800);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [channelSlug, site]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.documentElement.classList.add('merchant-trust-open');
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('merchant-trust-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const count = stats?.count ?? 0;
  const avg5 = stats?.avg_rating ? Math.min(5, Math.max(0, stats.avg_rating / 2)) : null;

  return (
    <>
      <button
        type="button"
        className="merchant-trust-badge"
        aria-haspopup="dialog"
        aria-label="24K Trust — merchant profile and reviews"
        onClick={() => setOpen(true)}
      >
        <span className="merchant-trust-badge-logo">24K</span>
        <span className="merchant-trust-badge-copy">
          <strong>{avg5 != null ? avg5.toFixed(1) : '24K Trust'}</strong>
          <span>{count > 0 ? `${count} reviews` : 'Trust center'}</span>
        </span>
        <span className="merchant-trust-badge-stars" aria-hidden="true">
          {avg5 != null
            ? '★'.repeat(Math.min(5, Math.max(1, Math.round(avg5))))
            : '★'}
        </span>
      </button>

      {open
        ? createPortal(
            <div className="merchant-trust-modal-root" role="presentation">
              <button
                type="button"
                className="merchant-trust-scrim"
                aria-label="Close"
                onClick={() => setOpen(false)}
              />
              <div
                className="merchant-trust-modal"
                role="dialog"
                aria-modal="true"
                aria-label="24K Trust"
              >
                <button
                  type="button"
                  className="merchant-trust-close"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                >
                  ×
                </button>
                <MerchantTrustCard
                  profile={profile}
                  stats={stats}
                  reviews={reviews}
                  market={market}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
