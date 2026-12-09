import Link from 'next/link';
import { StarRating } from '@/components/ui/StarRating';
import { localizePath } from '@/lib/market/market-path';
import type { MerchantProfile } from '@/config/merchant';
import type { ContentStats } from '@/lib/content/client';

export type TrustReview = {
  id: string;
  name: string;
  stars: number;
  text: string;
  productName?: string;
};

function hrefFor(url: string, market: string): string {
  if (!url) return '';
  if (url.startsWith('/')) return localizePath(url, market);
  return url;
}

function external(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function MerchantTrustCard({
  profile,
  stats,
  reviews,
  market,
  showTrustLink = false,
  hideTrustLink = false,
}: {
  profile: MerchantProfile;
  stats: ContentStats | null;
  reviews: TrustReview[];
  market: string;
  showTrustLink?: boolean;
  hideTrustLink?: boolean;
}) {
  const count = stats?.count ?? 0;
  const avg10 = Number(stats?.avg_rating ?? 0);
  const avg5 = avg10 > 0 ? Math.min(5, Math.max(0, avg10 / 2)) : null;
  const distribution = stats?.rating_distribution;
  const totalForBars = ['5', '4', '3', '2', '1'].reduce(
    (sum, star) => sum + Number(distribution?.[star as '1' | '2' | '3' | '4' | '5'] ?? 0),
    0,
  );

  return (
    <div className="merchant-trust-card">
      <header className="merchant-trust-head">
        <div>
          <p className="merchant-trust-eyebrow">24K Trust</p>
          <h2>{profile.legalName}</h2>
          <p className="merchant-trust-address">{profile.legalAddress}</p>
        </div>
        <div className="merchant-trust-score">
          {avg5 != null ? (
            <>
              <strong>{avg5.toFixed(1)}</strong>
              <StarRating count={avg5} />
              <span>{count} reviews</span>
            </>
          ) : (
            <span>No customer reviews yet</span>
          )}
        </div>
      </header>

      {distribution && totalForBars > 0 ? (
        <div className="merchant-trust-bars" aria-label="Rating distribution">
          {['5', '4', '3', '2', '1'].map((star) => {
            const value = Number(distribution[star as '5'] ?? 0);
            const percent = Math.round((value / totalForBars) * 100);
            return (
              <div className="merchant-trust-bar" key={star}>
                <span>{star}★</span>
                <div>
                  <i style={{ width: `${percent}%` }} />
                </div>
                <b>{value}</b>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="merchant-trust-grid">
        <section>
          <h3>Merchant details</h3>
          <dl>
            <div>
              <dt>VAT / tax ID</dt>
              <dd>{profile.vatId || '—'}</dd>
            </div>
            <div>
              <dt>Registration no.</dt>
              <dd>{profile.registerNo || '—'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{profile.phone || '—'}</dd>
            </div>
            <div>
              <dt>Support hours</dt>
              <dd>{profile.supportHours || '—'}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{profile.memberSince || '—'}</dd>
            </div>
          </dl>
        </section>

        <section>
          <h3>Buyer protection</h3>
          <p>{profile.guarantee}</p>
          <p className="merchant-trust-note">
            {profile.isPlaceholder
              ? 'Company registration details are being finalized. Contact support for current legal information.'
              : 'Buyer protection, returns and shipping follow the policies linked below.'}
          </p>
        </section>
      </div>

      {reviews.length > 0 ? (
        <section className="merchant-trust-reviews">
          <div className="merchant-trust-reviews-head">
            <h3>Latest reviews</h3>
            {showTrustLink ? (
              <Link href={localizePath('/trust', market)}>View all</Link>
            ) : null}
          </div>
          <div className="merchant-trust-review-list">
            {reviews.map((review) => (
              <article key={review.id}>
                <div>
                  <strong>{review.name}</strong>
                  <StarRating count={review.stars} variant="compact" />
                </div>
                {review.productName ? <p>{review.productName}</p> : null}
                <blockquote>{review.text}</blockquote>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <footer className="merchant-trust-links">
        {[
          ['Terms', profile.termsUrl],
          ['Privacy', profile.privacyUrl],
          ['Returns', profile.returnsUrl],
          ['Shipping', profile.shippingUrl],
          ['Buyer protection', profile.buyerProtectionUrl],
        ].map(([label, url]) =>
          url ? (
            <a
              key={label}
              href={hrefFor(url, market)}
              {...(external(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {label}
            </a>
          ) : null,
        )}
        {!showTrustLink && !hideTrustLink ? (
          <Link href={localizePath('/trust', market)}>24K Trust center</Link>
        ) : null}
      </footer>
    </div>
  );
}
