'use client';

import type { ReactNode, RefObject } from 'react';
import { useTranslation } from '@/i18n';
import { ReviewAvatar } from '@/components/product/ReviewAvatar';
import { LazyReviewComposer } from '@/components/product/LazyReviewComposer';
import { StarRating } from '@/components/ui/StarRating';

export type PdpDisplayReview = {
  id?: string;
  name: string;
  meta: string;
  stars: number;
  text: string;
  images?: string[];
  likes: number;
};

export interface PdpReviewsSectionProps {
  reviewsRef: RefObject<HTMLDivElement>;
  reviewsInitialLoading: boolean;
  reviewCountLabel: string;
  hasReviews: boolean;
  displayAvgScore: number | null;
  starDisplay: ReactNode;
  reviewTags: string[];
  productSku: string | null;
  productSlug: string;
  productName: string;
  onSubmitted: () => void;
  reviewsPaging: boolean;
  apiReviews: PdpDisplayReview[];
  likedReviews: Record<string, boolean>;
  likeCounts: Record<string, number>;
  toggleLike: (reviewId: string, baseLikes: number) => void;
  reviewTotalPages: number;
  reviewPage: number;
  setReviewPage: (page: number | ((p: number) => number)) => void;
}

export function PdpReviewsSection({
  reviewsRef,
  reviewsInitialLoading,
  reviewCountLabel,
  hasReviews,
  displayAvgScore,
  starDisplay,
  reviewTags,
  productSku,
  productSlug,
  productName,
  onSubmitted,
  reviewsPaging,
  apiReviews,
  likedReviews,
  likeCounts,
  toggleLike,
  reviewTotalPages,
  reviewPage,
  setReviewPage,
}: PdpReviewsSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="pdp-reviews" id="pdp-reviews" ref={reviewsRef}>
      {!reviewsInitialLoading && (
        <div className="rv-head">
          <div className="rv-summary">
            <span className="rv-count">{reviewCountLabel}</span>
            {hasReviews && displayAvgScore != null && (
              <>
                <span className="rv-divider" />
                <span className="rv-score">
                  <b>{displayAvgScore}</b>
                  <span className="rv-stars">{starDisplay}</span>
                </span>
              </>
            )}
          </div>
          <span className="rv-verified">
            <svg viewBox="0 0 1024 1024" aria-hidden="true">
              <path d="M512 53.3L170.7 192v277.3c0 192 137 372.5 341.3 423.4 204.3-50.9 341.3-231.4 341.3-423.4V192L512 53.3z m158.9 295.8L477.6 542.4c-12.5 12.5-32.8 12.5-45.3 0l-79.2-79.2c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l56.6 56.5 170.6-170.6c12.5-12.5 32.8-12.5 45.3 0s12.5 32.8 0 45.3z" />
            </svg>
            {t('productDetail.reviewsVerified')}
          </span>
        </div>
      )}

      {hasReviews && reviewTags.length > 0 && (
        <div className="rv-tags">
          {reviewTags.map((tag) => (
            <span className="rv-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}

      {productSku && (
        <LazyReviewComposer
          productSku={productSku}
          productSlug={productSlug}
          productName={productName}
          onSubmitted={onSubmitted}
        />
      )}

      <div className={`rv-list${reviewsPaging ? ' is-paging' : ''}`}>
        {reviewsInitialLoading && (
          <div className="rv-loading-skel" aria-hidden="true">
            <div className="rv-loading-line" />
            <div className="rv-loading-line rv-loading-line-sm" />
            <div className="rv-loading-line" />
          </div>
        )}
        {!reviewsInitialLoading && !hasReviews && (
          <p className="rv-empty">{t('reviews.empty')}</p>
        )}
        {!reviewsInitialLoading &&
          hasReviews &&
          apiReviews.map((review) => (
            <div className="rv-item" key={review.id ?? review.name}>
              <div className="rv-top">
                <div className="rv-user">
                  <ReviewAvatar seed={review.id ?? review.name} name={review.name} />
                  <span className="rv-name">{review.name}</span>
                  <span className="rv-meta">{review.meta}</span>
                </div>
                <button
                  className={`rv-like${review.id && likedReviews[review.id] ? ' is-liked' : ''}`}
                  type="button"
                  aria-pressed={Boolean(review.id && likedReviews[review.id])}
                  disabled={!review.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (review.id) toggleLike(review.id, review.likes);
                  }}
                >
                  <svg viewBox="0 0 1024 1024" aria-hidden="true">
                    <path d="M313.6 426.7l170.7-298.6c11.8-20.6 33.7-33.4 57.4-33.4 36.5 0 66.1 29.6 66.1 66.1v6.3l-29.9 175.6h203.6c54.6 0 98.9 44.3 98.9 98.9 0 9.5-1.4 19-4.1 28.1l-79.3 270.7c-16.5 56.4-68.3 95.2-127.1 95.2H336c-17.7 0-32-14.3-32-32V442.7c0-5.6 1.5-11.1 4.3-16z m-152.9 9.3c26.5 0 48 21.5 48 48v320c0 26.5-21.5 48-48 48s-48-21.5-48-48V484c0-26.5 21.5-48 48-48z" />
                  </svg>
                  <span className="rv-like-count">
                    {review.id ? (likeCounts[review.id] ?? review.likes) : review.likes}
                  </span>
                </button>
              </div>
              <div className="rv-rate">
                <StarRating count={review.stars} />
              </div>
              {review.images && (
                <div className="rv-images">
                  {review.images.map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      className="rv-img"
                      src={img}
                      alt=""
                      loading="lazy"
                    />
                  ))}
                </div>
              )}
              <p className="rv-text">{review.text}</p>
            </div>
          ))}
      </div>

      {hasReviews && reviewTotalPages > 1 && (
        <div className={`rv-pagination${reviewsPaging ? ' is-paging' : ''}`}>
          <button
            className="rv-nav"
            aria-label={t('productDetail.prevPage')}
            type="button"
            disabled={reviewPage <= 1 || reviewsPaging}
            onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
          >
            ‹
          </button>
          {Array.from({ length: Math.min(reviewTotalPages, 5) }, (_, i) => i + 1).map(
            (p) => (
              <button
                key={p}
                className={`rv-page${reviewPage === p ? ' is-active' : ''}`}
                type="button"
                disabled={reviewsPaging}
                onClick={() => setReviewPage(p)}
              >
                {p}
              </button>
            ),
          )}
          <button
            className="rv-nav"
            aria-label={t('productDetail.nextPage')}
            type="button"
            disabled={reviewPage >= reviewTotalPages || reviewsPaging}
            onClick={() => setReviewPage((p) => Math.min(reviewTotalPages, p + 1))}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
