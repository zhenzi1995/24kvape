'use client';

import type { ReactNode, RefObject } from 'react';
import type { VariantOption } from '@/lib/saleor/product-detail-fields';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import {
  buildHeroCdnUrl,
  HERO_IMAGE_WIDTH,
  GALLERY_IMAGE_WIDTH,
  thumbImageSrc,
} from '@/lib/runtime/prefetch-image';

type GalleryUrlItem = { url: string; alt: string };
type ImageState = { url: string; alt: string };

function heroSrcWithFallbacks(rawUrl: string, size: number) {
  const primary = buildHeroCdnUrl(rawUrl, size);
  // 回退只用同源 CDN 原链，勿混入 /_next/image（会水合不一致）
  const fallbacks = rawUrl && rawUrl !== primary ? [rawUrl] : [];
  return { src: primary, fallbackSrcs: fallbacks };
}

export interface PdpGalleryProps {
  isDesktop: boolean;
  galleryUrls: GalleryUrlItem[];
  activeThumb: number;
  userPickedThumb: boolean;
  selectedVariantImageUrl?: string;
  variantOptions: VariantOption[];
  setActiveThumb: (index: number) => void;
  setUserPickedThumb: (picked: boolean) => void;
  setSelectedVariantId: (id: string) => void;
  stableImage: ImageState | undefined;
  pendingImage: ImageState | null;
  setStableImage: (image: ImageState | undefined) => void;
  setPendingImage: (image: ImageState | null) => void;
  setLightboxOpen: (open: boolean) => void;
  gallerySliderRef: RefObject<HTMLDivElement>;
  handleGalleryScroll: () => void;
  handleThumbPrefetch: (url: string) => void;
  shareButton: ReactNode;
  productName: string;
  displayImage?: GalleryUrlItem;
}

export function PdpGallery({
  isDesktop,
  galleryUrls,
  activeThumb,
  userPickedThumb,
  selectedVariantImageUrl,
  variantOptions,
  setActiveThumb,
  setUserPickedThumb,
  setSelectedVariantId,
  stableImage,
  pendingImage,
  setStableImage,
  setPendingImage,
  setLightboxOpen,
  gallerySliderRef,
  handleGalleryScroll,
  handleThumbPrefetch,
  shareButton,
  displayImage,
}: PdpGalleryProps) {
  return (
    <div className={`pdp-gallery${!isDesktop ? ' pdp-gallery--swipe' : ''}`}>
      {isDesktop ? (
        <>
          {galleryUrls.length > 1 && (
            <div className="gallery-thumbs">
              {galleryUrls.map((item, i) => (
                <button
                  key={item.url}
                  type="button"
                  className={`thumb${
                    (userPickedThumb ? activeThumb === i : selectedVariantImageUrl === item.url)
                      ? ' is-active'
                      : ''
                  }`}
                  onMouseEnter={() => handleThumbPrefetch(item.url)}
                  onFocus={() => handleThumbPrefetch(item.url)}
                  onClick={() => {
                    setActiveThumb(i);
                    setUserPickedThumb(true);
                    const matched = variantOptions.find((v) => v.imageUrl === item.url);
                    if (matched) setSelectedVariantId(matched.id);
                  }}
                >
                  <ProductFillImage
                    src={thumbImageSrc(item.url)}
                    alt={item.alt}
                    width={64}
                    height={64}
                    fit="cover"
                    loading={i < 6 ? 'eager' : 'lazy'}
                  />
                </button>
              ))}
            </div>
          )}

          <div
            className={`gallery-main${stableImage || pendingImage ? ' is-zoomable' : ''}`}
            onClick={() => {
              if (stableImage || pendingImage) setLightboxOpen(true);
            }}
          >
            <div className="main-fan">
              {stableImage && (() => {
                const hero = heroSrcWithFallbacks(stableImage.url, HERO_IMAGE_WIDTH);
                return (
                  <ProductFillImage
                    key={`stable-${stableImage.url}`}
                    src={hero.src}
                    fallbackSrcs={hero.fallbackSrcs}
                    alt={stableImage.alt}
                    width={460}
                    height={460}
                    fit="cover"
                    fill
                    priority
                    onLoad={() => window.dispatchEvent(new Event('pdp-main-image-loaded'))}
                  />
                );
              })()}
              {pendingImage && pendingImage.url !== stableImage?.url && (() => {
                const hero = heroSrcWithFallbacks(pendingImage.url, HERO_IMAGE_WIDTH);
                return (
                  <ProductFillImage
                    key={`pending-${pendingImage.url}`}
                    src={hero.src}
                    fallbackSrcs={hero.fallbackSrcs}
                    alt={pendingImage.alt}
                    width={460}
                    height={460}
                    fit="cover"
                    fill
                    priority
                    onLoad={() => {
                      setStableImage(pendingImage);
                      setPendingImage(null);
                      window.dispatchEvent(new Event('pdp-main-image-loaded'));
                    }}
                    style={{
                      opacity: 0,
                      pointerEvents: 'none',
                    }}
                  />
                );
              })()}
            </div>
          </div>
        </>
      ) : (
        <>
          <div
            className="gallery-slider"
            ref={gallerySliderRef}
            onScroll={handleGalleryScroll}
          >
            {(galleryUrls.length > 0 ? galleryUrls : displayImage ? [displayImage] : []).map(
              (item, index) => {
                const size = index === 0 ? HERO_IMAGE_WIDTH : GALLERY_IMAGE_WIDTH;
                const hero = heroSrcWithFallbacks(item.url, size);
                return (
                  <div className="gallery-slide" key={item.url}>
                    <ProductFillImage
                      src={hero.src}
                      fallbackSrcs={hero.fallbackSrcs}
                      alt={item.alt}
                      width={460}
                      height={460}
                      fit="cover"
                      fill
                      priority={index === 0}
                      decoding={index === 0 ? 'sync' : 'async'}
                      loading={index === 0 ? 'eager' : 'lazy'}
                    />
                  </div>
                );
              },
            )}
          </div>
          {shareButton}
          {galleryUrls.length > 1 && (
            <span className="gallery-index">
              {activeThumb + 1}/{galleryUrls.length}
            </span>
          )}
        </>
      )}
    </div>
  );
}
