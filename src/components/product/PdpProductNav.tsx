'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n';
import { api } from '@/sdk';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useLocale } from '@/contexts/LocaleContext';
import { formatPrice } from '@/lib/format';
import {
  findBrowseNeighbors,
  type PdpBrowseNavItem,
} from '@/lib/catalog/pdp-browse-nav';
import { buildOptimizedImageUrl, THUMB_IMAGE_WIDTH } from '@/lib/runtime/image-src';
import { ProductFillImage } from '@/components/ui/ProductFillImage';

interface PdpProductNavProps {
  slug: string;
}

type HoverSide = 'prev' | 'next' | 'list' | null;

interface NeighborsState {
  listPath: string;
  prev: PdpBrowseNavItem | null;
  next: PdpBrowseNavItem | null;
}

function PreviewCard({ item }: { item: PdpBrowseNavItem }) {
  const { languageCode } = useLocale();
  const img = item.thumbnail
    ? buildOptimizedImageUrl(item.thumbnail, THUMB_IMAGE_WIDTH)
    : null;
  const priceLabel = item.price
    ? formatPrice(item.price, '—', languageCode)
    : null;

  return (
    <div className="pdp-product-nav-preview">
      <div className="pdp-product-nav-preview-img">
        {img ? (
          <ProductFillImage src={img} alt="" fill />
        ) : (
          <span className="pdp-product-nav-preview-ph" aria-hidden="true" />
        )}
      </div>
      <div className="pdp-product-nav-preview-copy">
        <strong>{item.name}</strong>
        {item.subtitle ? <em>{item.subtitle}</em> : null}
        {priceLabel ? <span>{priceLabel}</span> : null}
      </div>
    </div>
  );
}

/** 加购下方：上一件 / 返回列表 / 下一件（对标竞品 PDP 导航） */
export function PdpProductNav({ slug }: PdpProductNavProps) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const router = useRouter();
  const [neighbors, setNeighbors] = useState<NeighborsState | null>(null);
  const [hover, setHover] = useState<HoverSide>(null);

  useEffect(() => {
    const fromSession = findBrowseNeighbors(slug);
    if (fromSession && (fromSession.prev || fromSession.next)) {
      setNeighbors(fromSession);
      return;
    }

    let cancelled = false;
    const listPath = fromSession?.listPath ?? '/shop';

    void api.catalog.neighbors(slug).then((data) => {
      if (cancelled) return;
      setNeighbors({
        listPath: data?.listPath || listPath,
        prev: data?.prev ?? null,
        next: data?.next ?? null,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const listHref = lp(neighbors?.listPath || '/shop');
  const prev = neighbors?.prev ?? null;
  const next = neighbors?.next ?? null;
  const preview =
    hover === 'prev' ? prev : hover === 'next' ? next : null;

  const goProduct = (item: PdpBrowseNavItem) => {
    router.push(lp(`/products/${item.slug}`));
  };

  return (
    <div className="pdp-product-nav">
      <div
        className="pdp-product-nav-bar"
        onMouseLeave={() => setHover(null)}
      >
        <button
          type="button"
          className="pdp-product-nav-btn"
          disabled={!prev}
          aria-label={t('productDetail.navPrev')}
          onMouseEnter={() => setHover(prev ? 'prev' : null)}
          onFocus={() => setHover(prev ? 'prev' : null)}
          onClick={() => prev && goProduct(prev)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M14.5 6.5 9 12l5.5 5.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <Link
          href={listHref}
          prefetch={false}
          className="pdp-product-nav-btn pdp-product-nav-btn--list"
          aria-label={t('productDetail.navBackToList')}
          onMouseEnter={() => setHover('list')}
          onFocus={() => setHover('list')}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="5" width="5.5" height="5.5" rx="0.8" stroke="currentColor" strokeWidth="1.6" />
            <rect x="13.5" y="5" width="5.5" height="5.5" rx="0.8" stroke="currentColor" strokeWidth="1.6" />
            <rect x="5" y="13.5" width="5.5" height="5.5" rx="0.8" stroke="currentColor" strokeWidth="1.6" />
            <rect x="13.5" y="13.5" width="5.5" height="5.5" rx="0.8" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </Link>

        <button
          type="button"
          className="pdp-product-nav-btn"
          disabled={!next}
          aria-label={t('productDetail.navNext')}
          onMouseEnter={() => setHover(next ? 'next' : null)}
          onFocus={() => setHover(next ? 'next' : null)}
          onClick={() => next && goProduct(next)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M9.5 6.5 15 12l-5.5 5.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {hover === 'list' ? (
          <div className="pdp-product-nav-tip" role="tooltip">
            {t('productDetail.navBackToList')}
          </div>
        ) : null}
      </div>

      {preview ? <PreviewCard item={preview} /> : null}
    </div>
  );
}
