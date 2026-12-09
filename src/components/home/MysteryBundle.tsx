'use client';

import Link from 'next/link';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import type { ProductListItem } from '@/lib/saleor/types';
import { formatPrice } from '@/lib/format';
import { MYSTERY_BUNDLE_COLLECTION_SLUG } from '@/config/store.config';
import { HOME_MYSTERY_BOX_IMAGES, HOME_MYSTERY_BOX_SERIES } from '@/config/home-mystery';
import { LIST_IMAGE_WIDTH } from '@/lib/runtime/image-src';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { MysteryBoxArt } from '@/components/home/MysteryBoxArt';
import { useProductWarmer } from '@/hooks/useProductWarmer';

interface MysteryBundleProps {
  products: ProductListItem[];
}

export function MysteryBundle({ products }: MysteryBundleProps) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const warmer = useProductWarmer();
  const items = products.slice(0, 4);
  const slots =
    items.length > 0
      ? items.map((product, i) => ({ type: 'product' as const, product, i }))
      : HOME_MYSTERY_BOX_SERIES.map((series, i) => ({
          type: 'placeholder' as const,
          series,
          i,
        }));

  return (
    <section className="flash" aria-label={t('home.mysteryTitle')}>
      <Link className="flash-head flash-head--photo" href={lp(`/collections/${MYSTERY_BUNDLE_COLLECTION_SLUG}`)}>
        {/* 盲盒头图底：果汁横幅右侧产品区，左侧红色渐变压住自带文案 */}
        <img
          className="flash-head-bg"
          src="/home/home-banner-4-v33.png"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
        />
        <span className="flash-head-shade" aria-hidden="true" />
        <span className="flash-head-inner">
          <svg className="flash-bolt" viewBox="0 0 1024 1024" aria-hidden="true">
            <path d="M349.1 1024c-6.4 0-12.8-1.9-18.3-5.8-10.7-7.6-15.3-21.2-11.3-33.7l81.4-254.3H229.5c-11.4 0-21.8-6.8-26.3-17.3-4.5-10.5-2.3-22.7 5.6-30.9L612.9 13.5c9.1-9.4 23.5-11.4 34.8-4.8 11.3 6.6 16.6 20.1 12.9 32.7l-72.6 247.3h166.9c11.1 0 21.3 6.4 26 16.5 4.7 10.1 3 22-4.3 30.4L372.3 1015.6c-5.9 6.8-14.4 8.4-23.2 8.4z" />
          </svg>
          <span className="flash-title">{t('home.mysteryTitle')}</span>
          <span className="flash-sub">{t('home.mysterySub')}</span>
          <svg className="head-arrow" viewBox="0 0 1024 1024" aria-hidden="true">
            <path d="M323.7 111.7c19.8-19.8 50.7-21.8 72.7-5.9l6.9 5.9 362.1 362.1c19.8 19.8 21.8 50.7 5.9 72.6l-5.9 7-362.1 362.1c-22 22-57.7 22-79.6 0-19.8-19.8-21.8-50.7-5.9-72.7l5.9-7 322.1-322.2-322.1-322.2c-19.8-19.8-21.8-50.7-5.9-72.7l5.9-7z" />
          </svg>
        </span>
      </Link>

      <div className="flash-list">
        {slots.map((slot) => {
          if (slot.type === 'placeholder') {
            const boxSrc = HOME_MYSTERY_BOX_IMAGES[slot.i % HOME_MYSTERY_BOX_IMAGES.length];
            return (
              <div key={slot.series.id} className="flash-card flash-card-placeholder">
                <div className="flash-img">
                  {boxSrc ? (
                    <ProductFillImage
                      src={boxSrc}
                      alt={t('home.mysteryTag')}
                      width={LIST_IMAGE_WIDTH}
                      height={LIST_IMAGE_WIDTH}
                      fit="contain"
                      priority={slot.i < 2}
                    />
                  ) : (
                    <MysteryBoxArt tone={slot.series.tone} label={t('home.mysteryTag')} />
                  )}
                </div>
                <div className="flash-price">
                  <span className="now">{t('home.mysteryComingSoon')}</span>
                  <span className="name">{t(slot.series.nameKey)}</span>
                </div>
                <div className="flash-bottom">
                  <div className="flash-info">
                    <div className="flash-disc">
                      <span className="off">{t('home.mysteryHot')}</span>
                      <span className="tag">{t('home.mysteryTag')}</span>
                    </div>
                    <div className="flash-rate">
                      <span className="stars">☆☆☆☆☆</span>
                      <span className="ai-sum">{t('home.mysteryPick')}</span>
                    </div>
                  </div>
                  <button className="buy-btn" type="button" disabled tabIndex={-1} aria-hidden="true">
                    <svg className="buy-icon" viewBox="0 0 1024 1024" aria-hidden="true">
                      <path d="M349.1 1024c-6.4 0-12.8-1.9-18.3-5.8-10.7-7.6-15.3-21.2-11.3-33.7l81.4-254.3H229.5c-11.4 0-21.8-6.8-26.3-17.3-4.5-10.5-2.3-22.7 5.6-30.9L612.9 13.5c9.1-9.4 23.5-11.4 34.8-4.8 11.3 6.6 16.6 20.1 12.9 32.7l-72.6 247.3h166.9c11.1 0 21.3 6.4 26 16.5 4.7 10.1 3 22-4.3 30.4L372.3 1015.6c-5.9 6.8-14.4 8.4-23.2 8.4z" />
                    </svg>
                    {t('home.mysteryBuy')}
                  </button>
                </div>
              </div>
            );
          }

          const { product, i } = slot;
          const price = product.pricing?.priceRange?.start?.gross;
          const series = HOME_MYSTERY_BOX_SERIES[i % HOME_MYSTERY_BOX_SERIES.length];
          const boxSrc = HOME_MYSTERY_BOX_IMAGES[i % HOME_MYSTERY_BOX_IMAGES.length];
          const href = lp(`/products/${product.slug}`);

          return (
            <Link
              key={product.id}
              className="flash-card"
              href={href}
              {...warmer(product, href)}
            >
              <div className={`flash-img${boxSrc ? '' : ' flash-img--art'}`}>
                {boxSrc ? (
                  <ProductFillImage
                    src={boxSrc}
                    alt={t(series.nameKey)}
                    width={LIST_IMAGE_WIDTH}
                    height={LIST_IMAGE_WIDTH}
                    fit="contain"
                    priority={i < 2}
                  />
                ) : (
                  <MysteryBoxArt tone={series.tone} label={t(series.nameKey)} />
                )}
              </div>
              <div className="flash-price">
                <span className="now">{formatPrice(price)}</span>
                {/* 盲盒不展示真实型号，避免剧透 */}
                <span className="name">{t(series.nameKey)}</span>
              </div>
              <div className="flash-bottom">
                <div className="flash-info">
                  <div className="flash-disc">
                    <span className="off">{t('home.mysteryHot')}</span>
                    <span className="tag">{t('home.mysteryTag')}</span>
                  </div>
                  <div className="flash-rate">
                    <span className="stars">☆☆☆☆☆</span>
                    <span className="ai-sum">{t('home.mysteryPick')}</span>
                  </div>
                </div>
                <button className="buy-btn" type="button">
                  <svg className="buy-icon" viewBox="0 0 1024 1024" aria-hidden="true">
                    <path d="M349.1 1024c-6.4 0-12.8-1.9-18.3-5.8-10.7-7.6-15.3-21.2-11.3-33.7l81.4-254.3H229.5c-11.4 0-21.8-6.8-26.3-17.3-4.5-10.5-2.3-22.7 5.6-30.9L612.9 13.5c9.1-9.4 23.5-11.4 34.8-4.8 11.3 6.6 16.6 20.1 12.9 32.7l-72.6 247.3h166.9c11.1 0 21.3 6.4 26 16.5 4.7 10.1 3 22-4.3 30.4L372.3 1015.6c-5.9 6.8-14.4 8.4-23.2 8.4z" />
                  </svg>
                  {t('home.mysteryBuy')}
                </button>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
