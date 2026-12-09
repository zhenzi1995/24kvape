'use client';

import { ReviewAvatar } from '@/components/product/ReviewAvatar';
import { StarRating } from '@/components/ui/StarRating';
import Link from 'next/link';
import { AccountPagination } from '@/components/account/AccountPagination';
import { REVIEWS_PAGE_SIZE } from '@/config/pagination.config';
import { useClientPagination } from '@/hooks/useClientPagination';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useUserReviews } from '@/hooks/useUserReviews';
import { useTranslation } from '@/i18n';

export function ReviewsPanel() {
  const { lp } = useLocalizedPath();
  const { t } = useTranslation();
  const { reviews, loading, error } = useUserReviews();
  const {
    pageItems: pageReviews,
    page,
    setPage,
    totalPages,
    pageNumbers,
    showPagination,
  } = useClientPagination(reviews, REVIEWS_PAGE_SIZE);

  return (
    <>
      <div className="acc-welcome">
        <h1>{t('account.reviews')}</h1>
        <p>{t('reviews.subtitle')}</p>
      </div>

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('reviews.all')}</h2>
        </div>

        {loading ? (
          <div className="acc-empty-block">
            <p>{t('reviews.loading')}</p>
          </div>
        ) : error ? (
          <div className="acc-empty-block">
            <p>{t('reviews.loadError')}</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="acc-empty-block">
            <p>{t('reviews.empty')}</p>
            <Link className="acc-empty-cta" href={lp('/')}>
              {t('reviews.browse')}
            </Link>
          </div>
        ) : (
          <>
            <div className="acc-review-list">
              {pageReviews.map((review) => (
                <article key={review.id} className="acc-review-item">
                  <div className="acc-review-head">
                    <ReviewAvatar seed={review.id} size={32} />
                    <div>
                      <StarRating count={review.rating} className="acc-review-stars" />
                      <span className="acc-review-product">{review.productName}</span>
                    </div>
                  </div>
                  {review.images && review.images.length > 0 && (
                    <div className="acc-review-images">
                      {review.images.map((img, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={i}
                          className="acc-review-img"
                          src={img}
                          alt=""
                          loading="lazy"
                        />
                      ))}
                    </div>
                  )}
                  <p className="acc-review-body">{review.content}</p>
                  <time className="acc-review-date">{review.date}</time>
                </article>
              ))}
            </div>
            {showPagination && (
              <AccountPagination
                page={page}
                totalPages={totalPages}
                pageNumbers={pageNumbers}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
