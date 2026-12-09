'use client';

import { useRef, useState } from 'react';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import { useCanReviewProduct } from '@/hooks/useCanReviewProduct';
import { useTranslation } from '@/i18n';
import { api } from '@/sdk';
import { safeGetAuthTokens } from '@/lib/auth/logto-safe-token';

const MAX_PHOTOS = 6;
const MAX_SIZE = 5 * 1024 * 1024;

interface ReviewComposerProps {
  productSku: string;
  productSlug?: string | null;
  productName?: string | null;
  onSubmitted?: () => void;
}

interface PendingPhoto {
  file: File;
  preview: string;
}

export function ReviewComposer({
  productSku,
  productSlug,
  productName,
  onSubmitted,
}: ReviewComposerProps) {
  const { t } = useTranslation();
  const { client, isAuthenticated } = useRawLogtoClient();
  const { canReview, loading: gateLoading } = useCanReviewProduct({
    slug: productSlug,
    name: productName,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState('');
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [busy, setBusy] = useState<false | 'uploading' | 'submitting'>(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []).filter(
      (f) => f.type.startsWith('image/') && f.size <= MAX_SIZE,
    );
    setPhotos((prev) => {
      const next = [...prev];
      for (const file of list) {
        if (next.length >= MAX_PHOTOS) break;
        next.push({ file, preview: URL.createObjectURL(file) });
      }
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (rating < 1) {
      setError(t('review.errorRating'));
      return;
    }
    if (!content.trim()) {
      setError(t('review.errorContent'));
      return;
    }

    try {
      const auth = await safeGetAuthTokens(client);
      if (!auth) {
        setError(t('review.errorSubmit'));
        return;
      }

      const mediaLinks: string[] = [];
      if (photos.length > 0) {
        setBusy('uploading');
        for (const photo of photos) {
          try {
            mediaLinks.push(await api.reviews.uploadImage(photo.file, auth));
          } catch {
            throw new Error('upload');
          }
        }
      }

      setBusy('submitting');
      await api.reviews.submit(
        { sku: productSku, rating: rating * 2, content: content.trim(), mediaLinks },
        auth,
      );

      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      setPhotos([]);
      setContent('');
      setRating(0);
      setSuccess(true);
      onSubmitted?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(
        message === 'upload'
          ? t('review.errorUpload')
          : message && message !== 'submit'
            ? message
            : t('review.errorSubmit'),
      );
    } finally {
      setBusy(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (gateLoading) {
    return null;
  }

  if (!canReview) {
    return null;
  }

  const activeRating = hoverRating || rating;

  return (
    <form className="rv-composer" onSubmit={handleSubmit}>
      <h3 className="rv-composer-title">{t('review.write')}</h3>

      <div className="rv-composer-field">
        <span className="rv-composer-label">{t('review.ratingLabel')}</span>
        <div className="rv-composer-stars" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`rv-star-btn${n <= activeRating ? ' is-on' : ''}`}
              onMouseEnter={() => setHoverRating(n)}
              onClick={() => setRating(n)}
              aria-label={`${n}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="rv-composer-field">
        <label className="rv-composer-label" htmlFor="rv-content">
          {t('review.contentLabel')}
        </label>
        <textarea
          id="rv-content"
          className="rv-composer-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('review.contentPlaceholder')}
          rows={4}
        />
      </div>

      <div className="rv-composer-field">
        <div className="rv-composer-photos">
          {photos.map((photo, i) => (
            <div className="rv-composer-photo" key={photo.preview}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.preview} alt="" />
              <button
                type="button"
                className="rv-composer-photo-del"
                onClick={() => removePhoto(i)}
                aria-label={t('review.removePhoto')}
              >
                ×
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              className="rv-composer-add"
              onClick={() => fileInputRef.current?.click()}
            >
              <span>＋</span>
              <small>{t('review.addPhotos')}</small>
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={handlePick}
        />
        <span className="rv-composer-hint">{t('review.photosHint')}</span>
      </div>

      {error && <p className="rv-composer-error">{error}</p>}
      {success && <p className="rv-composer-success">{t('review.success')}</p>}

      <button type="submit" className="rv-composer-submit" disabled={Boolean(busy)}>
        {busy === 'uploading'
          ? t('review.uploading')
          : busy === 'submitting'
            ? t('review.submitting')
            : t('review.submit')}
      </button>
    </form>
  );
}
