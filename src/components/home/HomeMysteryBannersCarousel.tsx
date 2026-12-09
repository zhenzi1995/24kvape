'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import type { ResolvedHomeBanner } from '@/lib/catalog/home-banners';
import { BRAND } from '@/config/brand';

const AUTO_MS = 5500;
/** 与 CSS @media (max-width: 768px) 一致：手机只下手机图，不再双下 PC+手机 */
const MOBILE_MQ = '(max-width: 768px)';

/**
 * 全球站首页 banner：PC / 移动两套图。
 * 用 <picture> 按媒体查询只请求一张，避免手机端把 PC 大图也 eager 下来拖死 LCP。
 */
export function HomeMysteryBanners({ banners }: { banners: ResolvedHomeBanner[] }) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const total = banners.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (next: number) => {
      if (total <= 0) return;
      setIndex(((next % total) + total) % total);
    },
    [total],
  );

  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % total);
    }, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [paused, total]);

  if (total === 0) return null;

  return (
    <section
      className="mystery-banners"
      aria-label={t('home.mysteryTitle')}
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="mystery-banners-viewport">
        <div
          className="mystery-banners-track"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {banners.map((banner, i) => {
            const copyInImage = banner.copyInImage;
            const label = banner.alt || (banner.altKey ? t(banner.altKey) : BRAND.name);
            const hasMobile = banner.mobileImage !== banner.desktopImage;
            const eager = i === 0;
            return (
              <Link
                key={banner.id}
                className={`mystery-banner mystery-banner--${banner.theme} mystery-banner--photo${
                  copyInImage ? ' mystery-banner--copy-in-image' : ''
                }${i === index ? ' is-active' : ''}`}
                href={lp(banner.href)}
                aria-hidden={i !== index}
                tabIndex={i === index ? 0 : -1}
                aria-label={label}
              >
                <div className="mystery-banner-bg" aria-hidden="true">
                  <div className="mystery-banner-picture">
                    {hasMobile ? (
                      <picture>
                        <source media={MOBILE_MQ} srcSet={banner.mobileImage} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banner.desktopImage}
                          alt=""
                          width={640}
                          height={320}
                          sizes="(max-width: 768px) 100vw, min(100vw, 1300px)"
                          loading={eager ? 'eager' : 'lazy'}
                          decoding={eager ? 'sync' : 'async'}
                          fetchPriority={eager ? 'high' : 'auto'}
                          className="mystery-banner-photo"
                        />
                      </picture>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={banner.desktopImage}
                        alt=""
                        width={640}
                        height={320}
                        sizes="(max-width: 768px) 100vw, min(100vw, 1300px)"
                        loading={eager ? 'eager' : 'lazy'}
                        decoding={eager ? 'sync' : 'async'}
                        fetchPriority={eager ? 'high' : 'auto'}
                        className="mystery-banner-photo"
                      />
                    )}
                  </div>
                  <span className="mystery-banner-shade" />
                </div>
                {copyInImage ? null : (
                  <div className="mystery-banner-copy">
                    <p className="mystery-banner-kicker">{t('channelRegion.hub-market')}</p>
                    {banner.titleKey ? (
                      <h2 className="mystery-banner-title">{t(banner.titleKey)}</h2>
                    ) : null}
                    {banner.subKey ? (
                      <p className="mystery-banner-sub">{t(banner.subKey)}</p>
                    ) : null}
                    {banner.ctaKey ? (
                      <span className="mystery-banner-cta">{t(banner.ctaKey)}</span>
                    ) : null}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {total > 1 ? (
        <>
          <button
            type="button"
            className="mystery-banner-nav mystery-banner-nav--prev"
            aria-label={t('home.mysteryBannerPrev')}
            onClick={() => go(index - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="mystery-banner-nav mystery-banner-nav--next"
            aria-label={t('home.mysteryBannerNext')}
            onClick={() => go(index + 1)}
          >
            ›
          </button>
          <div className="mystery-banner-dots" role="tablist">
            {banners.map((banner, i) => (
              <button
                key={banner.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${i + 1} / ${total}`}
                className={`mystery-banner-dot${i === index ? ' is-active' : ''}`}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
