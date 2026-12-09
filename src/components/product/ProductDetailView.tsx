'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import type { Product } from '@/lib/saleor/types';
import { formatPrice } from '@/lib/format';
import { formatFlavorLabelFull } from '@/lib/catalog/flavor-label';
import { useCart } from '@/contexts/CartContext';
import { useQuickAdd } from '@/contexts/QuickAddContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { getProductSku } from '@/lib/comments/product-sku';
import { useProductReviews } from '@/hooks/useProductReviews';
import { useSaleCountdown } from '@/hooks/useSaleCountdown';
import { AddToCartSuccessModal } from '@/components/product/AddToCartSuccessModal';
import { StatusToast } from '@/components/ui/StatusToast';
import { StarRating } from '@/components/ui/StarRating';
import { useShareOrCopy } from '@/hooks/useShareOrCopy';
import { buildCartItemFromVariant } from '@/lib/cart/build-cart-item';
import type { GalleryLightboxItem } from '@/components/product/GalleryLightbox';
import { parseProductDescription } from '@/lib/saleor/product-description';
import {
  buildAttributeSpecs,
  buildProductGallery,
  buildVariantOptions,
  getAttributeRichHtml,
  getProductDetailHtml,
} from '@/lib/saleor/product-detail-fields';
import { SHOW_PDP_RICH_DETAILS } from '@/config/store.config';
import { calcFlashSaleOriginPrice } from '@/lib/pdp/pricing';
import { resolveFlashSaleLabel } from '@/lib/catalog/flash-sale-label';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { resolveDealDiscountPercent } from '@/lib/catalog/fake-deals';
import { isVariantOutOfStock, variantMaxQuantity } from '@/lib/saleor/stock';
import { resolveDisplayStock } from '@/lib/saleor/warehouse-stock';
import { useLiveWarehouseProduct } from '@/hooks/useLiveWarehouseStock';
import { buildQuickAddFromProduct } from '@/lib/saleor/product-quick-add';
import { refreshQuickAdd } from '@/lib/cart/quick-add-cache';
import { PdpTopBar } from '@/components/product/PdpTopBar';
import { PdpFastDeliveryBanner } from '@/components/product/PdpFastDeliveryBanner';
import { PdpAfterCart } from '@/components/product/PdpAfterCart';
import type { ProductReviewSeed } from '@/lib/comments/product-review-seed';
import type { ChannelDeliveryEstimate } from '@/lib/saleor/channel-delivery';
import { getPdpFaq } from '@/lib/catalog/product-detail-data';
import { recordBrowseHistory } from '@/lib/catalog/browse-history';
import {
  getFreeShippingProgress,
  useFreeShippingOffer,
} from '@/hooks/useFreeShippingOffer';
import { hardenProductTitleDisplay } from '@/lib/catalog/format-product-card-title';
import { PdpGallery } from '@/components/product/PdpGallery';
import { PdpFlavorStrip } from '@/components/product/PdpFlavorStrip';
import { PdpFlavorRows } from '@/components/product/PdpFlavorRows';
import { PdpFlavorGrid } from '@/components/product/PdpFlavorGrid';
import { PdpShippingBar } from '@/components/product/PdpShippingBar';
import { PdpMobileSectionNav } from '@/components/product/PdpMobileSectionNav';
import { QuantitySelect } from '@/components/product/QuantitySelect';
import { ProductFillImage } from '@/components/ui/ProductFillImage';
import { buildOptimizedImageUrl } from '@/lib/runtime/image-src';
import { useDesktopMediaQuery } from '@/hooks/useDesktopMediaQuery';
import { clampQuantity, QTY_PICK_MIN } from '@/lib/cart/quantity';
import {
  buildDisplaySubtitle,
  pickDefaultVariantId,
  SUMMARY_MAX_LEN,
} from '@/lib/pdp/pdp-helpers';
import { api } from '@/sdk';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import {
  prefetchOptimizedImage,
  prefetchHeroCdnImages,
  buildHeroCdnUrl,
  HERO_IMAGE_WIDTH,
  THUMB_IMAGE_WIDTH,
} from '@/lib/runtime/prefetch-image';
import { PdpSeoDetailSection } from '@/components/product/PdpSeoDetailSection';
import { ProductContentSections } from '@/components/product/ProductContentSections';
import type { RenderedSection } from '@/components/product/content-section-types';
import { isContentEngineEnabled } from '@/lib/content/client';

const GalleryLightbox = dynamic(
  () =>
    import('@/components/product/GalleryLightbox').then((m) => ({
      default: m.GalleryLightbox,
    })),
  { ssr: false },
);

const PdpReviewsSection = dynamic(
  () =>
    import('@/components/product/PdpReviewsSection').then((m) => ({
      default: m.PdpReviewsSection,
    })),
  {
    ssr: false,
    loading: () => <div className="pdp-reviews pdp-reviews--lazy" aria-hidden />,
  },
);

interface ProductDetailViewProps {
  product: Product;
  reviewSeed?: ProductReviewSeed | null;
  /** 实际拉取商品的渠道，结账时写入购物车 */
  sourceChannel?: string;
  deliveryEstimate?: ChannelDeliveryEstimate | null;
  /** 服务端按 UA 判断的首屏布局，避免先桌面后手机的跳动 */
  initialDesktop?: boolean;
  /** 服务端预取的内容位，避免客户端二次拉取 */
  contentSections?: RenderedSection[];
}

export function ProductDetailView({
  product: productProp,
  reviewSeed = null,
  sourceChannel,
  deliveryEstimate = null,
  initialDesktop = true,
  contentSections,
}: ProductDetailViewProps) {
  const { addItem, itemCount, items: cartItems, hydrated: cartHydrated } =
    useCart();
  const { openQuickAdd, primeQuickAdd } = useQuickAdd();
  const { t, languageCode } = useTranslation();
  const { lp } = useLocalizedPath();
  const { region, channelSlug } = useLocale();
  const ops = useStorefrontOps();
  const cartSourceChannel = sourceChannel ?? channelSlug;
  // 静态包打开后再拉仓存；日更库存不必重打包
  const product = useLiveWarehouseProduct(productProp, cartSourceChannel);

  const { isDesktop } = useDesktopMediaQuery(initialDesktop);
  const layoutDesktop = isDesktop;

  const price = product.pricing?.priceRange?.start?.gross;
  const gallery = buildProductGallery(product);
  const variantOptions = buildVariantOptions(product);
  const attributeSpecs = buildAttributeSpecs(product);
  const specsRichHtml = getAttributeRichHtml(product, 'specifications');
  const hasSpecsBlock =
    attributeSpecs.length > 0 || Boolean(specsRichHtml);
  // 主站默认不展示长详情；SHOW_PDP_RICH_DETAILS 打开后才渲染
  const detailHtml = SHOW_PDP_RICH_DETAILS
    ? getProductDetailHtml(product)
    : '';
  const { plain: descriptionPlain } = parseProductDescription(
    product.description,
  );
  const displaySubtitle = useMemo(
    () => buildDisplaySubtitle(descriptionPlain, product.name),
    [descriptionPlain, product.name],
  );
  const pdpFaq = getPdpFaq(t);

  const productSku = getProductSku(product);
  const {
    reviews: apiReviews,
    total: reviewTotal,
    avgScore,
    summaries,
    page: reviewPage,
    totalPages: reviewTotalPages,
    setPage: setReviewPage,
    initialLoading: reviewsInitialLoading,
    paging: reviewsPaging,
    reload: reloadReviews,
  } = useProductReviews(productSku, reviewSeed);

  const countdown = useSaleCountdown(product);

  const displayReviewCount =
    reviewTotal > 0 ? reviewTotal.toLocaleString() : '0';
  const hasReviews = reviewTotal > 0;
  const displayAvgScore = hasReviews ? avgScore : null;
  const reviewCountLabel =
    reviewTotal === 1
      ? t('productDetail.reviewCountOne')
      : t('productDetail.reviewCount', { count: displayReviewCount });
  const { share, toastMessage: shareToast } = useShareOrCopy();
  const starDisplay =
    displayAvgScore != null ? (
      <StarRating count={displayAvgScore} />
    ) : null;

  const reviewTags = useMemo(() => {
    if (!hasReviews) return [];
    return summaries
      .slice(0, 3)
      .map((s) => s.trim().slice(0, SUMMARY_MAX_LEN))
      .filter(Boolean);
  }, [summaries, hasReviews]);

  const showMetaRow = true;

  const [activeThumb, setActiveThumb] = useState(0);
  const [userPickedThumb, setUserPickedThumb] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(() =>
    pickDefaultVariantId(variantOptions),
  );
  const [quantity, setQuantity] = useState(QTY_PICK_MIN);
  /** PC 口味网格：每个已选口味各自保留数量 */
  const [flavorQuantities, setFlavorQuantities] = useState<Record<string, number>>(
    () => {
      const id = pickDefaultVariantId(variantOptions);
      return id ? { [id]: QTY_PICK_MIN } : {};
    },
  );
  const [showAddedToast, setShowAddedToast] = useState(false);
  const [cartToastVariant, setCartToastVariant] = useState<'success' | 'error'>('success');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [stableImage, setStableImage] = useState<{ url: string; alt: string } | undefined>(() => {
    // 仅用服务端已有商品数据初始化，禁止读 sessionStorage（否则 SSR/CSR URL 不一致导致水合报错）
    const thumb = product.thumbnail?.url ?? product.media?.find((m) => m.type === 'IMAGE')?.url;
    return thumb ? { url: thumb, alt: product.name } : undefined;
  });
  const [pendingImage, setPendingImage] = useState<{ url: string; alt: string } | null>(null);
  const gallerySliderRef = useRef<HTMLDivElement>(null);
  const reviewsRef = useRef<HTMLDivElement>(null);
  const specsRef = useRef<HTMLDivElement>(null);
  const faqRef = useRef<HTMLDivElement>(null);
  const [likedReviews, setLikedReviews] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (isDesktop) return;
    document.body.classList.add('pdp-page');
    const hideStyle = document.createElement('style');
    hideStyle.id = 'hide-chatwoot-pdp';
    // 仅默认藏气泡；客服打开（body.chatwoot-open）时必须能显示正式窗口
    hideStyle.textContent =
      'body:not(.chatwoot-open) .woot-widget-holder, body:not(.chatwoot-open) .woot--bubble-holder, body:not(.chatwoot-open) #cw-widget-holder { display: none !important; visibility: hidden !important; }';
    document.head.appendChild(hideStyle);
    return () => {
      document.body.classList.remove('pdp-page');
      document.getElementById('hide-chatwoot-pdp')?.remove();
    };
  }, [isDesktop]);

  const galleryUrls = useMemo(() => {
    const seen = new Set<string>();
    const urls: { url: string; alt: string }[] = [];
    const push = (url?: string | null, alt?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      urls.push({ url, alt: alt || product.name });
    };
    for (const item of gallery) push(item.url, item.alt);
    for (const opt of variantOptions) push(opt.imageUrl, opt.imageAlt ?? opt.label);
    return urls;
  }, [gallery, variantOptions, product.name]);

  const selectVariant = useCallback(
    (variantId: string, opts?: { syncGallery?: boolean }) => {
      setSelectedVariantId(variantId);
      // 手机口味列表选中时不同步滚图，避免页面跳动
      if (opts?.syncGallery === false) return;
      setUserPickedThumb(false);
      const variant = variantOptions.find((v) => v.id === variantId);
      if (variant?.imageUrl) {
        const thumbIdx = galleryUrls.findIndex((item) => item.url === variant.imageUrl);
        if (thumbIdx >= 0) {
          setActiveThumb(thumbIdx);
          const slider = gallerySliderRef.current;
          if (slider && slider.clientWidth > 0) {
            slider.scrollTo({
              left: thumbIdx * slider.clientWidth,
              behavior: 'smooth',
            });
          }
        }
      }
    },
    [variantOptions, galleryUrls],
  );

  const selectFlavorOnMobile = useCallback(
    (variantId: string) => {
      selectVariant(variantId, { syncGallery: false });
    },
    [selectVariant],
  );

  /** 手机：各口味独立数量（可并存） */
  const setMobileFlavorQuantity = useCallback(
    (variantId: string, next: number) => {
      const variant = variantOptions.find((v) => v.id === variantId);
      const max = variantMaxQuantity(variant?.stock);
      const capped = clampQuantity(Math.min(next, max));
      setFlavorQuantities((prev) => ({ ...prev, [variantId]: capped }));
      selectVariant(variantId, { syncGallery: false });
    },
    [variantOptions, selectVariant],
  );

  /** 点口味：只保留当前这一项（切换即替换，不累加列表） */
  const selectFlavorInGrid = useCallback(
    (variantId: string) => {
      selectVariant(variantId);
      setFlavorQuantities((prev) => ({
        [variantId]: prev[variantId] ?? QTY_PICK_MIN,
      }));
    },
    [selectVariant],
  );

  const setFlavorQuantity = useCallback(
    (variantId: string, next: number) => {
      const variant = variantOptions.find((v) => v.id === variantId);
      const max = variantMaxQuantity(variant?.stock);
      const capped = clampQuantity(Math.min(next, max));
      setFlavorQuantities({ [variantId]: capped });
      if (variantId !== selectedVariantId) {
        selectVariant(variantId);
      }
    },
    [variantOptions, selectedVariantId, selectVariant],
  );

  const lightboxItems = useMemo((): GalleryLightboxItem[] => {
    const variantByUrl = new Map(
      variantOptions
        .filter((v) => v.imageUrl)
        .map((v) => [v.imageUrl!, v] as const),
    );
    return galleryUrls.map((item) => {
      const variant = variantByUrl.get(item.url);
      return {
        url: item.url,
        alt: item.alt,
        variantLabel: variant?.label ?? null,
        variantId: variant?.id ?? null,
      };
    });
  }, [galleryUrls, variantOptions]);

  const selectedVariant = variantOptions.find((v) => v.id === selectedVariantId);
  const activeStock: number | undefined =
    selectedVariant?.stock ??
    (product.variants?.[0]
      ? resolveDisplayStock(product.variants[0])
      : undefined);
  const isOutOfStock = isVariantOutOfStock(activeStock);
  const allVariantsOutOfStock = useMemo(() => {
    if (variantOptions.length === 0) return isOutOfStock;
    return variantOptions.every((v) => isVariantOutOfStock(v.stock));
  }, [variantOptions, isOutOfStock]);
  const maxQuantity = variantMaxQuantity(activeStock);
  const showLowStockBadge =
    !isOutOfStock &&
    !allVariantsOutOfStock &&
    activeStock !== undefined &&
    activeStock > 0 &&
    activeStock <= 10;
  const flavorPreview = variantOptions.slice(0, 6);
  const flavorMoreCount = Math.max(0, variantOptions.length - flavorPreview.length);
  const selectedFlavorLabel = selectedVariant?.label
    ? formatFlavorLabelFull(selectedVariant.label)
    : '';

  const quickAddSeed = useMemo(
    () => buildQuickAddFromProduct(product, languageCode, cartSourceChannel),
    [product, languageCode, cartSourceChannel],
  );

  const quickAddPreview = useMemo(
    () => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      thumbnail: product.thumbnail?.url ?? galleryUrls[0]?.url ?? null,
      price: price ?? null,
    }),
    [product.id, product.slug, product.name, product.thumbnail?.url, galleryUrls, price],
  );

  const handleOpenQuickAdd = useCallback(() => {
    openQuickAdd(product.slug, quickAddPreview, quickAddSeed);
  }, [openQuickAdd, product.slug, quickAddPreview, quickAddSeed]);

  // 详情一进页就灌缓存 + 预热口味图，点开弹框零等待；后台再刷仓存
  useEffect(() => {
    primeQuickAdd(quickAddSeed);
    void refreshQuickAdd(product.slug, cartSourceChannel);
  }, [quickAddSeed, product.slug, cartSourceChannel, primeQuickAdd]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash !== '#pdp-reviews') return;

    const timer = window.setTimeout(() => {
      reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);

    return () => window.clearTimeout(timer);
  }, [product.slug]);

  const scrollToReviews = useCallback(() => {
    const el = reviewsRef.current;
    if (!el) return;
    const offset = isDesktop ? 24 : 96;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [isDesktop]);

  const handleGalleryScroll = useCallback(() => {
    const el = gallerySliderRef.current;
    if (!el || el.clientWidth === 0 || galleryUrls.length === 0) return;
    const idx = Math.max(
      0,
      Math.min(galleryUrls.length - 1, Math.round(el.scrollLeft / el.clientWidth)),
    );
    if (idx === activeThumb) return;
    setActiveThumb(idx);
    setUserPickedThumb(true);
    const url = galleryUrls[idx]?.url;
    const matched = variantOptions.find((v) => v.imageUrl === url);
    if (matched) setSelectedVariantId(matched.id);
  }, [galleryUrls, variantOptions, activeThumb]);

  useEffect(() => {
    recordBrowseHistory({
      slug: product.slug,
      name: product.name,
      imageUrl: product.thumbnail?.url ?? galleryUrls[0]?.url ?? null,
      priceAmount: price?.amount ?? null,
      currency: price?.currency ?? null,
      reviewCount: reviewTotal > 0 ? reviewTotal : undefined,
      reviewStars: displayAvgScore != null ? Math.round(displayAvgScore) : undefined,
    });
  }, [
    product.slug,
    product.name,
    product.thumbnail?.url,
    galleryUrls,
    price?.amount,
    price?.currency,
    reviewTotal,
    displayAvgScore,
  ]);

  const handleShare = useCallback(() => {
    void share({ title: product.name });
  }, [product.name, share]);

  const activeImage = galleryUrls[activeThumb] ?? galleryUrls[0] ?? gallery[0];
  // 优先级：用户手动点了缩略图 → 显示缩略图；否则若选了口味 → 显示口味图；再退回主图
  const displayImage =
    !userPickedThumb && selectedVariant?.imageUrl != null
      ? { url: selectedVariant.imageUrl, alt: selectedVariant.imageAlt ?? selectedVariant.label }
      : activeImage;

  const displayUrl = displayImage?.url;
  const displayAlt = displayImage?.alt ?? product.name;

  useEffect(() => {
    if (!displayUrl) {
      setStableImage(undefined);
      setPendingImage(null);
      return;
    }
    if (displayUrl === stableImage?.url) {
      setPendingImage(null);
      return;
    }
    const next = { url: displayUrl, alt: displayAlt };
    if (!stableImage?.url) {
      setStableImage(next);
      setPendingImage(null);
      return;
    }
    setPendingImage(next);
  }, [displayUrl, displayAlt, stableImage?.url]);

  useEffect(() => {
    if (galleryUrls.length <= 1) return;
    // 空闲时只预热下一张，减轻首屏带宽
    return scheduleIdle(
      () => prefetchHeroCdnImages(galleryUrls.slice(1, 2).map((g) => g.url)),
      { timeout: 5000, delay: 1200 },
    );
  }, [galleryUrls]);

  const handleThumbPrefetch = useCallback((url: string) => {
    prefetchOptimizedImage(url, THUMB_IMAGE_WIDTH);
    // 悬停时预热 CDN 主图，切换瞬间出图
    const img = new window.Image();
    img.decoding = 'async';
    img.src = buildHeroCdnUrl(url, HERO_IMAGE_WIDTH);
  }, []);

  const closeAddedToast = useCallback(() => setShowAddedToast(false), []);

  const showSuccessToast = useCallback(() => {
    setCartToastVariant('success');
    setShowAddedToast(true);
  }, []);

  const priceAmount = price?.amount ?? 0;
  const { percent: discount } = resolveDealDiscountPercent(
    ops.deals,
    channelSlug,
    product,
  );
  const originPrice =
    discount > 0 ? calcFlashSaleOriginPrice(priceAmount, discount) : priceAmount;

  const payDiscountAmount = useMemo(() => {
    if (!priceAmount) return 0;
    return Math.round(priceAmount * 0.088 * 100) / 100;
  }, [priceAmount]);

  const freeShippingOffer = useFreeShippingOffer(channelSlug);
  const freeShippingThreshold = freeShippingOffer?.amount ?? 0;
  const freeShippingCurrency =
    freeShippingOffer?.currency ?? price?.currency ?? region.currency;
  const freeShippingThresholdLabel = freeShippingOffer
    ? formatPrice(
        { amount: freeShippingOffer.amount, currency: freeShippingOffer.currency },
        '—',
        languageCode,
      )
    : '';
  /** 免运进度按购物车合计，不是当前口味单价 */
  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => sum + item.amount * item.quantity, 0),
    [cartItems],
  );
  const { left: shippingGap, progress: shippingProgress } = useMemo(
    () => getFreeShippingProgress(cartSubtotal, freeShippingOffer),
    [freeShippingOffer, cartSubtotal],
  );

  const applyQuantity = (next: number) => {
    const capped = Math.min(next, maxQuantity);
    setQuantity(clampQuantity(capped));
  };

  useEffect(() => {
    if (quantity < QTY_PICK_MIN) setQuantity(QTY_PICK_MIN);
    else if (quantity > maxQuantity) setQuantity(clampQuantity(maxQuantity));
  }, [selectedVariantId, quantity, maxQuantity]);

  const addCurrentToCart = (qty = 1): boolean => {
    if (!price) return false;
    const nextQty = clampQuantity(Math.min(qty, maxQuantity));
    if (nextQty < QTY_PICK_MIN) return false;
    addItem({
      ...buildCartItemFromVariant({
        productId: product.id,
        slug: product.slug,
        productName: product.name,
        variantId: selectedVariantId || product.variants?.[0]?.id,
        variantLabel: selectedVariant?.label,
        amount: price.amount,
        currency: price.currency,
        quantity: nextQty,
        imageUrl: displayImage?.url,
        presale: isOutOfStock,
        sourceChannel: cartSourceChannel,
      }),
      silent: true,
    });
    return true;
  };

  /** PC 口味网格：把所有已选数量的口味一并加购 */
  const addPickedFlavorsToCart = (): boolean => {
    if (!price) return false;
    const picked = Object.entries(flavorQuantities).filter(
      ([, q]) => q >= QTY_PICK_MIN,
    );
    if (picked.length === 0) {
      return addCurrentToCart(quantity);
    }
    let added = 0;
    for (const [variantId, qty] of picked) {
      const variant = variantOptions.find((v) => v.id === variantId);
      if (!variant) continue;
      const max = variantMaxQuantity(variant.stock);
      const nextQty = clampQuantity(Math.min(qty, max));
      if (nextQty < QTY_PICK_MIN) continue;
      const oos = isVariantOutOfStock(variant.stock);
      addItem({
        ...buildCartItemFromVariant({
          productId: product.id,
          slug: product.slug,
          productName: product.name,
          variantId,
          variantLabel: variant.label,
          amount: price.amount,
          currency: price.currency,
          quantity: nextQty,
          imageUrl: variant.imageUrl ?? displayImage?.url,
          presale: oos,
          sourceChannel: cartSourceChannel,
        }),
        silent: true,
      });
      added += 1;
    }
    return added > 0;
  };

  const addFlavorToCart = (variantId: string) => {
    if (!price) return;
    const variant = variantOptions.find((v) => v.id === variantId);
    if (!variant) return;
    const oos = isVariantOutOfStock(variant.stock);
    const max = variantMaxQuantity(variant.stock);
    const raw = flavorQuantities[variantId] ?? QTY_PICK_MIN;
    const nextQty = clampQuantity(Math.min(Math.max(raw, QTY_PICK_MIN), max));
    if (nextQty < QTY_PICK_MIN) return;
    addItem({
      ...buildCartItemFromVariant({
        productId: product.id,
        slug: product.slug,
        productName: product.name,
        variantId,
        variantLabel: variant.label,
        amount: price.amount,
        currency: price.currency,
        quantity: nextQty,
        imageUrl: variant.imageUrl ?? displayImage?.url,
        presale: oos,
        sourceChannel: cartSourceChannel,
      }),
      silent: true,
    });
    showSuccessToast();
  };

  const handleAddToCart = (qty = 1) => {
    /* PC：左选口味右加购。手机口味在页面里逐行加，不再弹层 */
    if (layoutDesktop && variantOptions.length > 0) {
      if (!addPickedFlavorsToCart()) return;
      showSuccessToast();
      return;
    }
    if (!addCurrentToCart(qty)) return;
    showSuccessToast();
  };

  const likeStorageKey = (id: string) => `24kvape_liked_${id}`;

  const reviewSyncKey = apiReviews
    .map((r) => `${r.id ?? ''}:${r.likes}`)
    .join('|');

  const likesHydratedKey = useRef<string | null>(null);

  useEffect(() => {
    likesHydratedKey.current = null;
  }, [productSku]);

  useEffect(() => {
    if (typeof window === 'undefined' || apiReviews.length === 0) return;
    const hydrateKey = `${productSku ?? ''}:${reviewSyncKey}`;
    if (likesHydratedKey.current === hydrateKey) return;
    likesHydratedKey.current = hydrateKey;

    const liked: Record<string, boolean> = {};
    for (const review of apiReviews) {
      if (!review.id) continue;
      const stored = window.localStorage.getItem(likeStorageKey(review.id)) === '1';
      if (!stored) continue;
      if (review.likes > 0) {
        liked[review.id] = true;
      } else {
        window.localStorage.removeItem(likeStorageKey(review.id));
      }
    }
    setLikedReviews(liked);
  }, [productSku, reviewSyncKey, apiReviews]);

  const toggleLike = (reviewId: string, baseLikes: number) => {
    const liked = !!likedReviews[reviewId];
    const action: 'like' | 'unlike' = liked ? 'unlike' : 'like';
    const current = likeCounts[reviewId] ?? baseLikes;
    const optimistic = Math.max(0, current + (liked ? -1 : 1));

    setLikedReviews((prev) => ({ ...prev, [reviewId]: !liked }));
    setLikeCounts((prev) => ({ ...prev, [reviewId]: optimistic }));

    void api.reviews
      .like(reviewId, action)
      .then(({ likes }) => {
        if (typeof likes === 'number') {
          setLikeCounts((prev) => ({ ...prev, [reviewId]: likes }));
        }
        if (liked) window.localStorage.removeItem(likeStorageKey(reviewId));
        else window.localStorage.setItem(likeStorageKey(reviewId), '1');
      })
      .catch(() => {
        // 请求失败：回滚乐观更新
        setLikedReviews((prev) => ({ ...prev, [reviewId]: liked }));
        setLikeCounts((prev) => ({ ...prev, [reviewId]: current }));
      });
  };

  const renderShareButton = (className: string) => (
    <button
      type="button"
      className={className}
      aria-label={t('productDetail.share')}
      onClick={(e) => {
        e.stopPropagation();
        void handleShare();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
      </svg>
    </button>
  );

  /** 移动端仍旧悬浮在商品图上；PC 放到标题后面 */
  const shareButton = renderShareButton('gallery-share');

  const shippingCurrentAmount = Math.min(
    freeShippingThreshold,
    Math.max(0, cartSubtotal),
  );
  const shippingCurrentLabel = formatPrice(
    {
      amount: shippingCurrentAmount,
      currency: freeShippingCurrency,
    },
    '—',
    languageCode,
  );
  const shippingGapLabel = formatPrice(
    { amount: shippingGap, currency: freeShippingCurrency },
    '—',
    languageCode,
  );
  const shippingBarLabel =
    shippingGap > 0
      ? t('productDetail.shippingGapShort', { amount: shippingGapLabel })
      : t('productDetail.freeShippingMet');

  const cartActions = (
    <button
      className={`btn-cart${isOutOfStock ? ' is-preorder' : ''}`}
      type="button"
      onClick={() => handleAddToCart(quantity)}
    >
      {isOutOfStock
        ? t('productDetail.preOrderCta')
        : t('productDetail.addToCart')}
    </button>
  );

  /** 桌面有口味：左网格选口味，右 sticky 放活动/价格/加购 */
  const ptLayout = layoutDesktop && variantOptions.length > 0;

  return (
    <section
      className={`pdp${!layoutDesktop ? ' pdp--mobile' : ''}${ptLayout ? ' pdp--pt' : ''}`}
    >
      {!layoutDesktop ? (
        <PdpMobileSectionNav
          hasFlavors={variantOptions.length > 0}
          hasSpecs={hasSpecsBlock || Boolean(detailHtml)}
        />
      ) : null}
      <PdpTopBar
        productSlug={product.slug}
        productName={product.name}
        categoryName={product.category?.name}
        categorySlug={product.category?.slug}
      />
      <div className="pdp-left">
        {ptLayout ? (
          <PdpFlavorGrid
            variants={variantOptions}
            selectedId={selectedVariantId}
            onSelect={selectFlavorInGrid}
            pickedIds={Object.keys(flavorQuantities)}
          />
        ) : (
          <PdpGallery
            isDesktop={layoutDesktop}
            galleryUrls={galleryUrls}
            activeThumb={activeThumb}
            userPickedThumb={userPickedThumb}
            selectedVariantImageUrl={selectedVariant?.imageUrl}
            variantOptions={variantOptions}
            setActiveThumb={setActiveThumb}
            setUserPickedThumb={setUserPickedThumb}
            setSelectedVariantId={setSelectedVariantId}
            stableImage={stableImage}
            pendingImage={pendingImage}
            setStableImage={setStableImage}
            setPendingImage={setPendingImage}
            setLightboxOpen={setLightboxOpen}
            gallerySliderRef={gallerySliderRef}
            handleGalleryScroll={handleGalleryScroll}
            handleThumbPrefetch={handleThumbPrefetch}
            shareButton={shareButton}
            productName={product.name}
            displayImage={displayImage}
          />
        )}

        {!ptLayout ? (
          <PdpReviewsSection
            reviewsRef={reviewsRef}
            reviewsInitialLoading={reviewsInitialLoading}
            reviewCountLabel={reviewCountLabel}
            hasReviews={hasReviews}
            displayAvgScore={displayAvgScore}
            starDisplay={starDisplay}
            reviewTags={reviewTags}
            productSku={productSku}
            productSlug={product.slug}
            productName={product.name}
            onSubmitted={reloadReviews}
            reviewsPaging={reviewsPaging}
            apiReviews={apiReviews}
            likedReviews={likedReviews}
            likeCounts={likeCounts}
            toggleLike={toggleLike}
            reviewTotalPages={reviewTotalPages}
            reviewPage={reviewPage}
            setReviewPage={setReviewPage}
          />
        ) : null}
        {!ptLayout ? <ProductContentSections productSku={productSku} initialSections={contentSections} /> : null}
      </div>

      <div className="pdp-info">
        <div className="pdp-title-wrap pdp-title-wrap--pt" id="pdp-product">
          <div className="pdp-title-line">
            <h1 className="pdp-title-block">
              {hardenProductTitleDisplay(product.name)}
            </h1>
            {layoutDesktop
              ? renderShareButton('pdp-title-share')
              : null}
          </div>
          {!ptLayout && showMetaRow ? (
            <div className="pdp-meta-inline">
              <button
                type="button"
                className="meta-rate meta-rate-link"
                onClick={scrollToReviews}
              >
                {hasReviews && displayAvgScore != null ? (
                  <>
                    <b>{displayAvgScore}</b>
                    <span className="stars">{starDisplay}</span>
                    <span className="meta-reviews-count">{reviewCountLabel}</span>
                  </>
                ) : (
                  <span className="meta-reviews-count">{reviewCountLabel}</span>
                )}
              </button>
            </div>
          ) : null}

          {ptLayout && displaySubtitle ? (
            <p className="pdp-pt-desc">{displaySubtitle}</p>
          ) : null}

          {ptLayout && showMetaRow ? (
            <div className="pdp-meta-inline pdp-meta-inline--after-desc">
              <button
                type="button"
                className="meta-rate meta-rate-link"
                onClick={scrollToReviews}
              >
                {hasReviews && displayAvgScore != null ? (
                  <>
                    <b>{displayAvgScore}</b>
                    <span className="stars">{starDisplay}</span>
                    <span className="meta-reviews-count">{reviewCountLabel}</span>
                  </>
                ) : (
                  <span className="meta-reviews-count">{reviewCountLabel}</span>
                )}
              </button>
            </div>
          ) : null}
        </div>

        <div className="pdp-buy-card">
          <div className="pdp-buy-card-delivery">
            {deliveryEstimate ? (
              <PdpFastDeliveryBanner estimate={deliveryEstimate} />
            ) : null}
          </div>
          <div className="price-module">
            <div className="pdp-buy-card-price">
              <div className="pdp-price">
                <div className="price-now-wrap">
                  <span className="price-now">
                    {formatPrice(price, '—', languageCode)}
                  </span>
                  {discount > 0 ? (
                    <span className="off-badge">-{discount}%</span>
                  ) : null}
                </div>
                {!ptLayout && originPrice > priceAmount ? (
                  <span className="price-origin">
                    <s>
                      {formatPrice(
                        {
                          amount: originPrice,
                          currency: price?.currency ?? region.currency,
                        },
                        '—',
                        languageCode,
                      )}
                    </s>
                  </span>
                ) : null}
              </div>
              {!ptLayout && payDiscountAmount > 0 ? (
                <p className="pay-today">
                  {t('productDetail.payDiscount', {
                    amount: formatPrice(
                      {
                        amount: payDiscountAmount,
                        currency: price?.currency ?? region.currency,
                      },
                      '—',
                      languageCode,
                    ),
                  })}
                </p>
              ) : null}
              <div className="pdp-price-sub">
                {isOutOfStock ? (
                  <span className="stock-presale">
                    {t('productDetail.presaleHint')}
                  </span>
                ) : showLowStockBadge ? (
                  <span className="stock-low">{t('productDetail.lowStock')}</span>
                ) : null}
              </div>
            </div>

            {countdown.enabled ? (
              <div className="pdp-countdown">
                <span className="cd-flash">
                  {resolveFlashSaleLabel(
                    countdown.label,
                    t('productDetail.flashSale'),
                  )}
                </span>
                <span className="cd-time">
                  {countdown.days > 0 && (
                    <>
                      <i className="cd-days">{countdown.days}</i>
                      <em className="cd-unit">d</em>
                    </>
                  )}
                  <i>{countdown.h}</i>
                  <em>:</em>
                  <i>{countdown.m}</i>
                  <em>:</em>
                  <i>{countdown.s}</i>
                </span>
              </div>
            ) : null}
          </div>

          {freeShippingOffer && layoutDesktop ? (
            <div className="shipping-bar shipping-bar--inline">
              <PdpShippingBar
                currentLabel={shippingCurrentLabel}
                goalLabel={freeShippingThresholdLabel}
                progress={shippingProgress}
                barLabel={shippingBarLabel}
              />
            </div>
          ) : null}

          <div className="pdp-buy-card-body">
            {!ptLayout && layoutDesktop ? (
              <PdpFlavorStrip
                variantOptions={variantOptions}
                selectedVariantId={selectedVariantId}
                selectVariant={selectVariant}
                flavorPreview={flavorPreview}
                flavorMoreCount={flavorMoreCount}
                selectedVariant={selectedVariant}
                selectedFlavorLabel={selectedFlavorLabel}
                quickAddSeed={quickAddSeed}
                primeQuickAdd={primeQuickAdd}
                onOpenQuickAdd={handleOpenQuickAdd}
              />
            ) : null}
            {!layoutDesktop && variantOptions.length > 0 ? (
              <div className="pdp-flavor-block">
                <PdpFlavorRows
                  variants={variantOptions}
                  selectedId={selectedVariantId}
                  quantities={flavorQuantities}
                  onSelect={selectFlavorOnMobile}
                  onQuantityChange={setMobileFlavorQuantity}
                />
              </div>
            ) : null}
            {!layoutDesktop && variantOptions.length === 0 ? (
              <div className="pdp-mobile-inline-buy">{cartActions}</div>
            ) : null}

            {layoutDesktop ? (
              <div className="pdp-sticky-actions pdp-sticky-actions--qty">
                {ptLayout && selectedVariant ? (
                  <div className="pdp-pt-selection">
                    <p className="pdp-pt-selection-label">
                      {t('productDetail.yourSelection')}
                    </p>
                    <div className="pdp-pt-selection-row">
                      <span className="pdp-pt-selection-thumb">
                        {selectedVariant.imageUrl ? (
                          <ProductFillImage
                            src={buildOptimizedImageUrl(
                              selectedVariant.imageUrl,
                              THUMB_IMAGE_WIDTH,
                            )}
                            fallbackSrcs={[selectedVariant.imageUrl]}
                            alt={selectedFlavorLabel}
                            width={56}
                            height={56}
                            fit="contain"
                          />
                        ) : null}
                      </span>
                      <span className="pdp-pt-selection-name">
                        {selectedFlavorLabel}
                      </span>
                    </div>
                  </div>
                ) : null}
                <QuantitySelect
                  quantity={
                    ptLayout
                      ? (flavorQuantities[selectedVariantId] ?? QTY_PICK_MIN)
                      : quantity
                  }
                  onChange={
                    ptLayout
                      ? (next) => setFlavorQuantity(selectedVariantId, next)
                      : applyQuantity
                  }
                  min={QTY_PICK_MIN}
                  max={maxQuantity}
                  className="pdp-pt-qty"
                />
                {cartActions}
                {ptLayout ? (
                  <div className="pdp-pt-cod" role="status">
                    <span className="pdp-pt-cod-badge">
                      {t('productDetail.cod')}
                    </span>
                    <span className="pdp-pt-cod-hint">{t('pay.cod.hint')}</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <PdpAfterCart freeShippingLabel={freeShippingThresholdLabel} />
        </div>

        {layoutDesktop && lightboxItems.length > 0 ? (
          <GalleryLightbox
            open={lightboxOpen}
            onClose={() => setLightboxOpen(false)}
            items={lightboxItems}
            initialIndex={Math.max(
              0,
              lightboxItems.findIndex(
                (g) => g.url === (pendingImage ?? stableImage ?? displayImage)?.url,
              ),
            )}
            onVariantChange={(variantId) => {
              if (variantId) {
                selectVariant(variantId);
              }
            }}
            quantity={quantity}
            maxQuantity={maxQuantity}
            onQuantityChange={applyQuantity}
            onAddToCart={() => handleAddToCart(quantity)}
            quantityDisabled={false}
            outOfStock={isOutOfStock}
          />
        ) : null}

        <AddToCartSuccessModal
          open={showAddedToast}
          onClose={closeAddedToast}
          variant={cartToastVariant}
        />

        <StatusToast message={shareToast} />

        {!ptLayout && displaySubtitle ? (
          <details className="pdp-info-panel" open>
            <summary className="pdp-info-panel-sum">
              {t('productDetail.description')}
            </summary>
            <p className="pdp-description-body">{displaySubtitle}</p>
          </details>
        ) : null}

        {!ptLayout && hasSpecsBlock ? (
        <div className="pdp-specs" id="pdp-specs" ref={specsRef}>
          <div className="specs-head">
            <span className="specs-label">
              <svg viewBox="0 0 1024 1024" aria-hidden="true">
                <path d="M734.8 109.7c105.8 0 191.6 85.8 191.7 191.6l0 421.4c0 105.8-85.8 191.6-191.7 191.6l-396.9 0c-105.8 0-191.6-85.8-191.6-191.6l0-421.4c0-105.8 85.8-191.6 191.6-191.6z m0 73.2l-396.9 0c-65.4 0-118.5 53.1-118.5 118.4l0 421.4c0 65.4 53.1 118.5 118.5 118.4l396.9 0c65.4 0 118.5-53.1 118.5-118.4l0-421.4c0-65.4-53.1-118.5-118.5-118.4z m-161.8 402.2c20.2 0 36.6 16.4 36.5 36.6 0 20.2-16.4 36.6-36.5 36.6l-170.7 0c-20.2 0-36.6-16.4-36.6-36.6 0-20.2 16.4-36.6 36.6-36.6l170.7 0z m73.1-207.2c20.2 0 36.6 16.4 36.6 36.6 0 20.2-16.4 36.6-36.6 36.5l-243.8 0c-20.2 0-36.6-16.4-36.6-36.5 0-20.2 16.4-36.6 36.6-36.6l243.8 0z" />
              </svg>
              {t('productDetail.specs')}
            </span>
            <span className="color-line" />
          </div>
          {specsRichHtml ? (
            <div
              className="pdp-seo-detail pdp-attr-rich"
              dangerouslySetInnerHTML={{ __html: specsRichHtml }}
            />
          ) : null}
          {attributeSpecs.length > 0 ? (
            <div className="specs-table">
              {attributeSpecs.map((row) => (
                <div className="spec-row" key={row.key}>
                  <span className="spec-key">{row.key}</span>
                  <span className="spec-val">{row.val}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        ) : null}

        {!ptLayout && detailHtml ? (
          <PdpSeoDetailSection
            html={detailHtml}
            sectionRef={hasSpecsBlock ? undefined : specsRef}
          />
        ) : null}

        {!ptLayout && !isContentEngineEnabled() ? (
          <div className="pdp-faq" id="pdp-faq" ref={faqRef}>
            <div className="specs-head">
              <span className="specs-label">
                <svg viewBox="0 0 1024 1024" aria-hidden="true">
                  <path d="M512 128C264.6 128 64 299.9 64 512c0 76.5 26.4 147.7 71.9 207.4L96 896l184.6-41.2C351.6 887.5 429.9 896 512 896c247.4 0 448-171.9 448-384S759.4 128 512 128z m0 96c-26.5 0-48 20.4-48 45.6 0 25.1 21.5 45.5 48 45.5s48-20.4 48-45.5c0-25.2-21.5-45.6-48-45.6z m40 480h-80V416h80v288z" />
                </svg>
                {t('productDetail.faq')}
              </span>
              <span className="color-line" />
            </div>
            <div className="faq-list">
              {pdpFaq.map((item) => (
                <details className="faq-item" key={item.q} open={item.open}>
                  <summary className="faq-q">
                    <span>{item.q}</span>
                    <span className="faq-toggle">
                      <svg viewBox="0 0 1024 1024" aria-hidden="true">
                        <path d="M512 672c-8.2 0-16.4-3.1-22.6-9.4L246.1 419.3c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L512 594.7l220.6-220.7c12.5-12.5 32.8-12.5 45.3 0s12.5 32.8 0 45.3L534.6 662.6c-6.2 6.3-14.4 9.4-22.6 9.4z" />
                      </svg>
                    </span>
                  </summary>
                  <div className="faq-a">{item.a}</div>
                </details>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {ptLayout ? (
        <div className="pdp-pt-below">
          <div className="pdp-pt-below-main">
            {hasSpecsBlock ? (
              <div className="pdp-specs" id="pdp-specs" ref={specsRef}>
                <div className="specs-head">
                  <span className="specs-label">
                    <svg viewBox="0 0 1024 1024" aria-hidden="true">
                      <path d="M734.8 109.7c105.8 0 191.6 85.8 191.7 191.6l0 421.4c0 105.8-85.8 191.6-191.7 191.6l-396.9 0c-105.8 0-191.6-85.8-191.6-191.6l0-421.4c0-105.8 85.8-191.6 191.6-191.6z m0 73.2l-396.9 0c-65.4 0-118.5 53.1-118.5 118.4l0 421.4c0 65.4 53.1 118.5 118.5 118.4l396.9 0c65.4 0 118.5-53.1 118.5-118.4l0-421.4c0-65.4-53.1-118.5-118.5-118.4z m-161.8 402.2c20.2 0 36.6 16.4 36.5 36.6 0 20.2-16.4 36.6-36.5 36.6l-170.7 0c-20.2 0-36.6-16.4-36.6-36.6 0-20.2 16.4-36.6 36.6-36.6l170.7 0z m73.1-207.2c20.2 0 36.6 16.4 36.6 36.6 0 20.2-16.4 36.6-36.6 36.5l-243.8 0c-20.2 0-36.6-16.4-36.6-36.5 0-20.2 16.4-36.6 36.6-36.6l243.8 0z" />
                    </svg>
                    {t('productDetail.specs')}
                  </span>
                  <span className="color-line" />
                </div>
                {specsRichHtml ? (
                  <div
                    className="pdp-seo-detail pdp-attr-rich"
                    dangerouslySetInnerHTML={{ __html: specsRichHtml }}
                  />
                ) : null}
                {attributeSpecs.length > 0 ? (
                  <div className="specs-table">
                    {attributeSpecs.map((row) => (
                      <div className="spec-row" key={row.key}>
                        <span className="spec-key">{row.key}</span>
                        <span className="spec-val">{row.val}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {detailHtml ? (
              <PdpSeoDetailSection
                html={detailHtml}
                sectionRef={hasSpecsBlock ? undefined : specsRef}
              />
            ) : null}

            <PdpReviewsSection
              reviewsRef={reviewsRef}
              reviewsInitialLoading={reviewsInitialLoading}
              reviewCountLabel={reviewCountLabel}
              hasReviews={hasReviews}
              displayAvgScore={displayAvgScore}
              starDisplay={starDisplay}
              reviewTags={reviewTags}
              productSku={productSku}
              productSlug={product.slug}
              productName={product.name}
              onSubmitted={reloadReviews}
              reviewsPaging={reviewsPaging}
              apiReviews={apiReviews}
              likedReviews={likedReviews}
              likeCounts={likeCounts}
              toggleLike={toggleLike}
              reviewTotalPages={reviewTotalPages}
              reviewPage={reviewPage}
              setReviewPage={setReviewPage}
            />
            <ProductContentSections productSku={productSku} initialSections={contentSections} />
          </div>

          {/* 桌面右栏：FAQ 放到 Specs 旁侧空位；内容引擎开启后由动态 FAQ 接管 */}
          <aside className="pdp-pt-below-aside" hidden={isContentEngineEnabled()}>
            {!isContentEngineEnabled() ? (
            <div className="pdp-faq" id="pdp-faq" ref={faqRef}>
              <div className="specs-head">
                <span className="specs-label">
                  <svg viewBox="0 0 1024 1024" aria-hidden="true">
                    <path d="M512 128C264.6 128 64 299.9 64 512c0 76.5 26.4 147.7 71.9 207.4L96 896l184.6-41.2C351.6 887.5 429.9 896 512 896c247.4 0 448-171.9 448-384S759.4 128 512 128z m0 96c-26.5 0-48 20.4-48 45.6 0 25.1 21.5 45.5 48 45.5s48-20.4 48-45.5c0-25.2-21.5-45.6-48-45.6z m40 480h-80V416h80v288z" />
                  </svg>
                  {t('productDetail.faq')}
                </span>
                <span className="color-line" />
              </div>
              <div className="faq-list">
                {pdpFaq.map((item) => (
                  <details className="faq-item" key={item.q} open={item.open}>
                    <summary className="faq-q">
                      <span>{item.q}</span>
                      <span className="faq-toggle">
                        <svg viewBox="0 0 1024 1024" aria-hidden="true">
                          <path d="M512 672c-8.2 0-16.4-3.1-22.6-9.4L246.1 419.3c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L512 594.7l220.6-220.7c12.5-12.5 32.8-12.5 45.3 0s12.5 32.8 0 45.3L534.6 662.6c-6.2 6.3-14.4 9.4-22.6 9.4z" />
                        </svg>
                      </span>
                    </summary>
                    <div className="faq-a">{item.a}</div>
                  </details>
                ))}
              </div>
            </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      {!isDesktop && variantOptions.length > 0 ? (
        <div className="pdp-flavor-dock">
          {freeShippingOffer ? (
            <div className="shipping-bar shipping-bar--inline">
              <PdpShippingBar
                currentLabel={shippingCurrentLabel}
                goalLabel={freeShippingThresholdLabel}
                progress={shippingProgress}
                barLabel={shippingBarLabel}
              />
            </div>
          ) : null}
          <div className="pdp-flavor-dock-actions">
            <Link
              className="pdp-flavor-dock-cart"
              href={lp('/cart')}
              aria-label={t('nav.cart')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M7 6h14l-1.5 9h-11z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M7 6 6 3H3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <circle cx="9" cy="20" r="1.4" fill="currentColor" />
                <circle cx="18" cy="20" r="1.4" fill="currentColor" />
              </svg>
              <span className="pdp-flavor-dock-cart-label">{t('nav.cart')}</span>
              {cartHydrated && itemCount > 0 ? (
                <span className="pdp-flavor-dock-badge">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              className="pdp-flavor-dock-add"
              disabled={!selectedVariantId}
              onClick={() => {
                if (!selectedVariantId) return;
                addFlavorToCart(selectedVariantId);
              }}
            >
              {t('productDetail.addToCart')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
