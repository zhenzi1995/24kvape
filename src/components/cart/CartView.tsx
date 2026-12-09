'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import type { CartItem } from '@/contexts/CartContext';
import { useCart } from '@/contexts/CartContext';
import { api } from '@/sdk';
import { useLocale } from '@/contexts/LocaleContext';
import { formatCurrency } from '@/lib/locale';
import type { ProductListItem } from '@/lib/saleor/types';
import { ProductCard } from '@/components/home/ProductCard';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { StatusToast } from '@/components/ui/StatusToast';
import { useTimedToast } from '@/hooks/useTimedToast';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import {
  ProductReviewStatsProvider,
  type InitialReviewStat,
} from '@/contexts/ProductReviewStatsContext';
import { getProductSku } from '@/lib/comments/product-sku';
import { CartHydratingSkeleton } from '@/components/cart/CartHydratingSkeleton';
import {
  CartPayPanel,
  type CartMobileDockState,
} from '@/components/cart/CartPayPanel';
import { LocalMarketSwitch } from '@/components/cart/LocalMarketSwitch';
import { formatPrice } from '@/lib/format';
import { PdpShippingBar } from '@/components/product/PdpShippingBar';
import {
  getFreeShippingProgress,
  useFreeShippingOffer,
} from '@/hooks/useFreeShippingOffer';
import { BUYNOW_KEY } from '@/lib/cart/buy-now';
import { getOrderMin, meetsOrderMin, QTY_PICK_MIN, QTY_MAX } from '@/lib/cart/quantity';
import { isCartItemOnChannel } from '@/lib/cart/cart-channel';
import { QuantityStepper } from '@/components/product/QuantityStepper';
import { useNarrowLayout } from '@/hooks/useDesktopMediaQuery';

class CartPayBoundary extends Component<
  { children: ReactNode },
  { message: string | null }
> {
  state = { message: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { message: error?.message || 'Payment panel failed' };
  }

  render() {
    if (this.state.message) {
      return <p className="cart-pay-error">{this.state.message}</p>;
    }
    return this.props.children;
  }
}

export { CartHydratingSkeleton };

interface CartViewProps {
  initialRecommendations?: ProductListItem[];
  initialReviewStats?: InitialReviewStat[];
  /** 手机端：items 只看商品，checkout 单独结算。桌面两页都展示完整购物车。 */
  mode?: 'items' | 'checkout';
  /** 服务端按 UA 判断的手机首帧布局，避免水合后跳动 */
  initialNarrow?: boolean;
}

/** 工具栏批量删除：简洁垃圾桶 */
function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M5 7h14M10 7V5h4v2m-7 0v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 11v6M14 11v6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function getCartLineLabels(item: CartItem): { title: string; variant?: string } {
  if (item.productName) {
    return {
      title: item.productName,
      variant: item.variantName,
    };
  }
  const parts = item.name.split(' · ');
  if (parts.length > 1) {
    return { title: parts[0], variant: parts.slice(1).join(' · ') };
  }
  return { title: item.name };
}

/** 查询渠道仓库存，按入参顺序返回每行的「库存紧张」标记 */
async function fetchPresaleRows(
  channel: string,
  lines: Array<{ variantId: string; channel: string }>,
): Promise<Array<{ presale: boolean }>> {
  const { byLine } = await api.stock.availability(lines, { channel });
  return byLine;
}

/** 购物车「猜你喜欢」：空购物车与有商品两种布局共用 */
function CartRecommendations({
  products,
  initialReviewStats,
}: {
  products: ProductListItem[];
  initialReviewStats?: InitialReviewStat[];
}) {
  const { t } = useTranslation();
  const ops = useStorefrontOps();
  const skus = useMemo(() => products.map(getProductSku), [products]);
  if (products.length === 0) return null;

  return (
    <section className="cart-reco">
      <h2>{t('cart.reco')}</h2>
      <div className="cart-reco-grid">
        <ProductReviewStatsProvider skus={skus} initialStats={initialReviewStats}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} ops={ops} />
          ))}
        </ProductReviewStatsProvider>
      </div>
    </section>
  );
}

export function CartView({
  initialRecommendations = [],
  initialReviewStats,
  mode = 'items',
  initialNarrow = false,
}: CartViewProps) {
  const cart = useCart();
  const { region, languageCode, channelSlug } = useLocale();
  /** 当前渠道整单起订量：国际站批发门槛 > 本地零售门槛（以 URL 渠道为准） */
  const orderMin = getOrderMin(channelSlug);
  const { t, siteLabel } = useTranslation();
  const { lp } = useLocalizedPath();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNow = searchParams.get('buynow') === '1';
  const narrow = useNarrowLayout(initialNarrow);
  const showItemsColumn = !narrow || mode === 'items';
  const showSummary = !narrow || mode === 'checkout';

  const removedToast = useTimedToast(2000);
  const [shippingCost, setShippingCost] = useState<{
    amount: number;
    currency: string;
  } | null>(null);
  const [recommendations, setRecommendations] = useState(initialRecommendations);
  const [recoReady, setRecoReady] = useState(initialRecommendations.length > 0);
  const [mobileDock, setMobileDock] = useState<CartMobileDockState | null>(null);
  const [dockPortal, setDockPortal] = useState<HTMLElement | null>(null);
  const onMobileDock = useCallback((state: CartMobileDockState) => {
    setMobileDock(state);
  }, []);

  useEffect(() => {
    setDockPortal(document.body);
  }, []);

  useEffect(() => {
    if (initialRecommendations.length > 0) return;
    if (!cart.hydrated) return;
    const narrowNow = window.matchMedia('(max-width: 960px)').matches;
    if (narrowNow && cart.items.length > 0) return;
    return scheduleIdle(() => {
      void api.catalog.products({ channel: region.channelSlug }).then((page) => {
        setRecommendations(page?.products ?? []);
        setRecoReady(true);
      });
    }, { timeout: 5000, delay: 800 });
  }, [initialRecommendations.length, region.channelSlug, cart.hydrated, cart.items.length]);

  const cartStockSignature = useMemo(
    () =>
      cart.items
        .map((i) => `${i.id}:${i.variantId ?? ''}:${i.sourceChannel ?? ''}`)
        .join('|'),
    [cart.items],
  );

  // 用渠道仓可用刷新预售标记（关 Track Inventory 后 quantityAvailable 不可靠）
  useEffect(() => {
    if (!cart.hydrated || cart.items.length === 0) return;
    const lines = cart.items
      .map((item) => ({
        cartId: item.id,
        variantId: item.variantId?.trim() || item.id,
        channel: item.sourceChannel?.trim() || region.channelSlug,
      }))
      .filter((l) => Boolean(l.variantId));
    if (lines.length === 0) return;

    let cancelled = false;
    void fetchPresaleRows(region.channelSlug, lines).then((rows) => {
      if (cancelled || !rows?.length) return;
      const flags: Record<string, boolean> = {};
      lines.forEach((line, index) => {
        const row = rows[index];
        if (row) flags[line.cartId] = Boolean(row.presale);
      });
      if (Object.keys(flags).length > 0) cart.syncPresaleFlags(flags);
    });
    return () => {
      cancelled = true;
    };
  }, [
    cart.hydrated,
    cartStockSignature,
    region.channelSlug,
    cart.syncPresaleFlags,
  ]);

  // 立即购买模式：商品来自临时会话存储，不进入真实购物车
  const [buyNowItems, setBuyNowItems] = useState<CartItem[]>([]);
  const [buyNowHydrated, setBuyNowHydrated] = useState(false);

  useEffect(() => {
    if (!isBuyNow) return;
    try {
      const raw = sessionStorage.getItem(BUYNOW_KEY);
      setBuyNowItems(raw ? (JSON.parse(raw) as CartItem[]) : []);
    } catch {
      setBuyNowItems([]);
    }
    setBuyNowHydrated(true);
  }, [isBuyNow]);

  const buyNowStockSignature = useMemo(
    () =>
      buyNowItems
        .map((i) => `${i.id}:${i.variantId ?? ''}:${i.sourceChannel ?? ''}`)
        .join('|'),
    [buyNowItems],
  );

  useEffect(() => {
    if (!isBuyNow || !buyNowHydrated || buyNowItems.length === 0) return;
    const lines = buyNowItems
      .map((item) => ({
        cartId: item.id,
        variantId: item.variantId?.trim() || item.id,
        channel: item.sourceChannel?.trim() || region.channelSlug,
      }))
      .filter((l) => Boolean(l.variantId));
    if (lines.length === 0) return;

    let cancelled = false;
    void fetchPresaleRows(region.channelSlug, lines).then((rows) => {
      if (cancelled || !rows?.length) return;
      setBuyNowItems((prev) => {
        let changed = false;
        const next = prev.map((item, index) => {
          const row = rows[index];
          if (!row) return item;
          const presale = Boolean(row.presale);
          if (Boolean(item.presale) === presale) return item;
          changed = true;
          return { ...item, presale };
        });
        if (!changed) return prev;
        try {
          sessionStorage.setItem(BUYNOW_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [
    isBuyNow,
    buyNowHydrated,
    buyNowStockSignature,
    region.channelSlug,
  ]);

  const persistBuyNow = (next: CartItem[]) => {
    setBuyNowItems(next);
    try {
      sessionStorage.setItem(BUYNOW_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
  };

  // 统一视图模型：根据模式取购物车或立即购买的数据
  const hydrated = isBuyNow ? buyNowHydrated : cart.hydrated;
  const items = isBuyNow ? buyNowItems : cart.items;
  const selectedItems = isBuyNow ? buyNowItems : cart.selectedItems;

  const isItemSelected = (id: string) =>
    isBuyNow ? true : cart.selectedIds.has(id);
  const channelItems = useMemo(
    () =>
      isBuyNow
        ? items
        : items.filter((i) => isCartItemOnChannel(i, channelSlug)),
    [isBuyNow, items, channelSlug],
  );
  const wrongChannelCount = isBuyNow ? 0 : items.length - channelItems.length;
  const allSelected = isBuyNow
    ? items.length > 0
    : channelItems.length > 0 &&
      channelItems.every((i) => cart.selectedIds.has(i.id));

  const updateItemQuantity = (id: string, quantity: number) => {
    if (quantity < QTY_PICK_MIN) return;
    if (isBuyNow) {
      const nextItems = buyNowItems.map((i) =>
        i.id === id ? { ...i, quantity } : i,
      );
      persistBuyNow(nextItems);
      const totalQty = nextItems.reduce((n, i) => n + i.quantity, 0);
      if (totalQty < orderMin) {
        removedToast.show(t('cart.minQtyToast', { qty: orderMin }));
      }
    } else {
      cart.updateQuantity(id, quantity);
    }
  };

  const subtotal = useMemo(
    () =>
      selectedItems.reduce((sum, item) => sum + item.amount * item.quantity, 0),
    [selectedItems],
  );
  const selectedQty = useMemo(
    () => selectedItems.reduce((n, i) => n + i.quantity, 0),
    [selectedItems],
  );
  /** 无有效勾选/合计为 0/未达起订量：禁止进结算、禁止支付 */
  const canCheckout =
    selectedItems.length > 0 && subtotal > 0 && meetsOrderMin(selectedQty, channelSlug);

  // 结算页直达且没有可结商品时退回购物车，避免 0 元空结算
  useEffect(() => {
    if (mode !== 'checkout' || isBuyNow) return;
    if (!hydrated) return;
    if (canCheckout) return;
    router.replace(lp('/cart'));
  }, [mode, isBuyNow, hydrated, canCheckout, router, lp]);

  const freeShippingOffer = useFreeShippingOffer(region.channelSlug);
  const { left: shippingLeft, progress: freeShippingProgress } =
    getFreeShippingProgress(subtotal, freeShippingOffer);
  const freeShippingLeft = freeShippingOffer ? shippingLeft : null;
  const freeShippingCurrency = freeShippingOffer?.currency ?? region.currency;
  const freeShippingCurrentLabel = formatPrice(
    {
      amount: Math.min(subtotal, freeShippingOffer?.amount ?? 0),
      currency: freeShippingCurrency,
    },
    '—',
    languageCode,
  );
  const freeShippingGoalLabel = freeShippingOffer
    ? formatPrice(
        { amount: freeShippingOffer.amount, currency: freeShippingOffer.currency },
        '—',
        languageCode,
      )
    : '';
  const freeShippingBarLabel =
    freeShippingLeft != null && freeShippingLeft > 0
      ? t('productDetail.shippingGapShort', {
          amount: formatPrice(
            { amount: freeShippingLeft, currency: freeShippingCurrency },
            '—',
            languageCode,
          ),
        })
      : t('cart.freeShippingDone');
  const freeShippingMet =
    Boolean(freeShippingOffer) &&
    freeShippingLeft != null &&
    freeShippingLeft <= 0;
  const effectiveShipping = freeShippingMet
    ? { amount: 0, currency: freeShippingCurrency }
    : shippingCost;
  const orderTotal =
    effectiveShipping != null
      ? subtotal + effectiveShipping.amount
      : subtotal;
  const shippingDisplay = freeShippingMet
    ? t('cart.freeShipping')
    : effectiveShipping != null
      ? formatCurrency(
          effectiveShipping.amount,
          effectiveShipping.currency,
          languageCode,
        )
      : t('cart.shippingCalc');
  const showFreeShippingBar =
    mode !== 'checkout' &&
    freeShippingOffer != null &&
    freeShippingLeft != null;

  const handleRemoveSelected = () => {
    selectedItems.forEach((item) => cart.removeItem(item.id));
    removedToast.show(t('cart.removedToast'));
  };

  const handleClearWrongChannel = () => {
    if (isBuyNow || wrongChannelCount === 0) return;
    const ids = items
      .filter((i) => !isCartItemOnChannel(i, channelSlug))
      .map((i) => i.id);
    cart.removeItems(ids);
    removedToast.show(t('cart.clearedWrongChannelToast', { count: ids.length }));
  };

  const renderWrongChannelBanner = () =>
    wrongChannelCount > 0 ? (
      <div className="cart-channel-mismatch-hint" role="status">
        <p className="cart-channel-mismatch-text">
          {t('cart.wrongChannelHint', { count: wrongChannelCount })}
        </p>
        <button
          type="button"
          className="cart-clear-wrong-btn"
          onClick={handleClearWrongChannel}
        >
          {t('cart.clearWrongChannel')}
        </button>
      </div>
    ) : null;

  const filteredRecommendations = recommendations.filter(
    (p) => !items.some((i) => i.id === p.id),
  ).slice(0, 4);

  if (!hydrated) {
    return <CartHydratingSkeleton />;
  }

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <div className="cart-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 1024 1024">
              <path d="M373.3 916.1c32.8 0 59.4-26.6 59.5-59.4 0-32.8-26.6-59.4-59.5-59.4-32.8 0-59.4 26.6-59.4 59.4 0 32.8 26.6 59.4 59.4 59.4z m396.2 0c32.8 0 59.4-26.6 59.5-59.4 0-32.8-26.6-59.4-59.5-59.4-32.8 0-59.4 26.6-59.4 59.4 0 32.8 26.6 59.4 59.4 59.4z m-684.2-815.1l90.3 17.4c49.9 9.6 88.7 49.2 97.2 99.4l2.3 13.8 486.2 0c91.4 0 165.5 74.1 165.5 165.5 0 8.8-0.7 17.6-2.1 26.3l-28.9 179.1c-12.6 78.3-80.2 135.8-159.4 135.8l-335.9 0c-80.8 0-149.1-59.7-160-139.6l-43-314.8-0.5-2.3-8.4-49.6c-2.5-15-14.2-26.9-29.1-29.8l-90.3-17.4c-23.1-4.4-38.3-26.8-33.9-49.9 4.4-23.1 26.8-38.3 50-33.9z m676 216l-473.2 0 36.9 270.1c5.2 37.7 37.4 65.9 75.5 65.9l335.9 0c37.4 0 69.3-27.1 75.2-64.1l28.9-179c0.7-4.2 1-8.5 1-12.8 0-44.3-35.9-80.2-80.2-80.1z" />
            </svg>
          </div>
          <h1>{t('cart.emptyTitle')}</h1>
          <p>{t('cart.emptyHint')}</p>
          <Link className="cart-empty-btn" href={lp('/')}>
            {t('cart.continue')}
          </Link>
          {channelSlug === 'hub-market' ? (
            <div className="cart-empty-local">
              <LocalMarketSwitch note={t('cart.globalMinQtyNote')} />
            </div>
          ) : null}
        </div>

        {recoReady && (
          <CartRecommendations
            products={filteredRecommendations}
            initialReviewStats={initialReviewStats}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`cart-page cart-page--${mode}`}>
      <div className="cart-head">
        {mode === 'checkout' ? (
          <Link className="cart-checkout-back" href={lp('/cart')}>
            {t('cart.viewFullCart')}
          </Link>
        ) : null}
        <h1>
          {mode === 'checkout' || isBuyNow
            ? t('cart.buyNowTitle')
            : t('cart.title', { count: items.reduce((n, i) => n + i.quantity, 0) })}
        </h1>
        <span className="cart-site-tag">{siteLabel}</span>
      </div>

      {selectedItems.reduce((n, i) => n + i.quantity, 0) < orderMin ? (
        <div className="cart-min-qty-block" role="status">
          <p className="cart-min-qty-hint">
            {t('cart.minQtyHint', { qty: orderMin })}
            {channelSlug === 'hub-market' ? (
              <>
                {' '}
                {t('cart.globalMinQtyNote')}
              </>
            ) : null}
          </p>
          {channelSlug === 'hub-market' ? <LocalMarketSwitch compact /> : null}
        </div>
      ) : channelSlug === 'hub-market' ? (
        /* 件数已够起订：仍给本地站入口，避免手机找不到顶栏切换 */
        <div className="cart-min-qty-block">
          <LocalMarketSwitch compact note={t('cart.globalMinQtyNote')} />
        </div>
      ) : null}

      {isBuyNow && (
        <p className="cart-buynow-hint">
          {t('cart.buyNowHint')}{' '}
          <Link href={lp('/cart')}>{t('cart.viewFullCart')}</Link>
        </p>
      )}

      <StatusToast message={removedToast.message} className="cart-toast" icon={null} />

      <div className="cart-layout">
        {showItemsColumn ? (
        <div className="cart-main">
          {!isBuyNow && (
            <div className="cart-toolbar">
              <label className="cart-check-all">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => cart.toggleSelectAll(e.target.checked)}
                />
                <span>{t('cart.selectAll', { count: items.length })}</span>
              </label>
              <button
                type="button"
                className="cart-delete-btn"
                disabled={selectedItems.length === 0}
                onClick={handleRemoveSelected}
                aria-label={t('cart.delete')}
                title={t('cart.delete')}
              >
                <TrashIcon />
              </button>
            </div>
          )}

          {renderWrongChannelBanner()}

          <div className="cart-list">
            {items.map((item) => {
              const onChannel = isBuyNow || isCartItemOnChannel(item, channelSlug);
              const checked = onChannel && isItemSelected(item.id);
              const lineTotal = item.amount * item.quantity;
              const { title, variant } = getCartLineLabels(item);
              return (
                <article
                  key={item.id}
                  className={`cart-item${onChannel ? '' : ' is-wrong-channel'}`}
                >
                  <label className="cart-item-check">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isBuyNow || !onChannel}
                      onChange={() =>
                        !isBuyNow && onChannel && cart.toggleSelect(item.id)
                      }
                    />
                  </label>

                  <Link
                    href={lp(`/products/${item.slug}`)}
                    className="cart-item-img"
                    style={{ background: item.bg ?? '#f5f5f5' }}
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={100}
                        height={100}
                        style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                      />
                    ) : (
                      <span>{item.emoji ?? '🛒'}</span>
                    )}
                  </Link>

                  {/* 标题；下一行价格左、数量右 */}
                  <div className="cart-item-top">
                    <Link
                      href={lp(`/products/${item.slug}`)}
                      className="cart-item-title"
                    >
                      {title}
                    </Link>
                    <div className="cart-item-price-row">
                      <div className="cart-item-price">
                        {formatCurrency(lineTotal, item.currency, languageCode)}
                      </div>
                    </div>
                  </div>

                  {/* 口味 + 数量（加减，无下拉） */}
                  <div className="cart-item-mid">
                    <div className="cart-item-flavor-row">
                      {variant ? (
                        <div className="cart-item-flavor">
                          <span className="cart-item-flavor-label">
                            {t('cart.flavorLabel')}
                          </span>
                          <p className="cart-item-variant">{variant}</p>
                        </div>
                      ) : (
                        <span className="cart-item-flavor-spacer" />
                      )}
                      <QuantityStepper
                        quantity={item.quantity}
                        onChange={(next) => updateItemQuantity(item.id, next)}
                        min={QTY_PICK_MIN}
                        max={QTY_MAX}
                        disabled={!onChannel}
                        className="cart-item-qty"
                      />
                    </div>
                  </div>

                  {!onChannel ? (
                    <p className="cart-item-wrong-channel">
                      {t('cart.wrongChannelLine')}
                    </p>
                  ) : item.presale ? (
                    <p className="cart-item-presale">
                      <span className="cart-presale-badge">
                        {t('cart.presaleBadge')}
                      </span>
                      {t('cart.presaleLine')}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
        ) : null}

        {showSummary ? (
        <aside className="cart-summary" id="cart-order-summary">
          <div className="cart-summary-card">
            <h2>{t('cart.summary')}</h2>
            {selectedItems.some((item) => item.presale) ? (
              <p className="cart-presale-hint">{t('cart.presaleHint')}</p>
            ) : null}
            {/* 手机结算页隐藏了左侧商品列，摘要里补精简商品行 */}
            {narrow && (mode === 'checkout' || isBuyNow) && selectedItems.length > 0 ? (
              <ul className="cart-summary-lines">
                {selectedItems.map((item) => {
                  const { title, variant } = getCartLineLabels(item);
                  const lineTotal = item.amount * item.quantity;
                  return (
                    <li key={item.id} className="cart-summary-line">
                      <Link
                        href={lp(`/products/${item.slug}`)}
                        className="cart-summary-line-img"
                        style={{ background: item.bg ?? '#1c1917' }}
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={title}
                            width={56}
                            height={56}
                            style={{
                              objectFit: 'contain',
                              width: '100%',
                              height: '100%',
                            }}
                          />
                        ) : (
                          <span>{item.emoji ?? '🛒'}</span>
                        )}
                      </Link>
                      <div className="cart-summary-line-body">
                        <Link
                          href={lp(`/products/${item.slug}`)}
                          className="cart-summary-line-title"
                        >
                          {title}
                        </Link>
                        {variant ? (
                          <p className="cart-summary-line-meta">{variant}</p>
                        ) : null}
                        <p className="cart-summary-line-meta">
                          × {item.quantity}
                          {item.presale ? (
                            <>
                              {' · '}
                              <span className="cart-presale-badge">
                                {t('cart.presaleBadge')}
                              </span>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <div className="cart-summary-line-price">
                        {formatCurrency(lineTotal, item.currency, languageCode)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {showFreeShippingBar ? (
              <div className="shipping-bar cart-shipping-bar">
                <PdpShippingBar
                  currentLabel={freeShippingCurrentLabel}
                  goalLabel={freeShippingGoalLabel}
                  progress={freeShippingProgress}
                  barLabel={freeShippingBarLabel}
                />
              </div>
            ) : null}

            {renderWrongChannelBanner()}

            <div className="cart-summary-row">
              <span>{t('cart.selected', { count: selectedItems.length })}</span>
              <span>
                {formatCurrency(subtotal, region.currency, languageCode)}
              </span>
            </div>
            <div className="cart-summary-row">
              <span>{t('cart.shipping')}</span>
              <span
                className={
                  freeShippingMet || effectiveShipping?.amount === 0
                    ? 'is-free-text'
                    : ''
                }
              >
                {shippingDisplay}
              </span>
            </div>
            <div className="cart-summary-divider" />
            <div className="cart-summary-total">
              <span>{t('cart.total')}</span>
              <strong>
                {formatCurrency(orderTotal, region.currency, languageCode)}
              </strong>
            </div>

            <div className="cart-summary-divider" />

            <CartPayBoundary>
              <CartPayPanel
                embedded
                buyNow={isBuyNow}
                selectedItems={selectedItems}
                subtotal={subtotal}
                currency={region.currency}
                shippingAmount={
                  freeShippingMet ? 0 : (shippingCost?.amount ?? null)
                }
                onShippingEstimate={setShippingCost}
                onMobileDock={onMobileDock}
              />
            </CartPayBoundary>

            <Link className="cart-continue" href={lp('/')}>
              {t('cart.continue')}
            </Link>
          </div>
        </aside>
        ) : null}
      </div>

      {dockPortal
        ? createPortal(
            mode === 'checkout' ? (
              <div
                className="cart-bottom-dock cart-bottom-dock--pay"
                aria-label={t('cart.total')}
              >
                <div className="cart-bottom-dock-total">
                  <span>{t('cart.total')}</span>
                  <strong>
                    {formatCurrency(
                      mobileDock?.dueAmount ?? orderTotal,
                      region.currency,
                      languageCode,
                    )}
                  </strong>
                </div>
                <button
                  type="button"
                  className="cart-bottom-dock-pay"
                  disabled={
                    !canCheckout || (mobileDock?.disabled ?? true)
                  }
                  onClick={() => {
                    if (!canCheckout) return;
                    mobileDock?.onPay();
                  }}
                >
                  {mobileDock?.label ??
                    t('pay.submit', {
                      count: selectedQty,
                    })}
                </button>
              </div>
            ) : (
              <div
                className="cart-bottom-dock cart-bottom-dock--go"
                aria-label={t('cart.goCheckout')}
              >
                <div className="cart-bottom-dock-total">
                  <span>{t('cart.total')}</span>
                  <strong>
                    {formatCurrency(orderTotal, region.currency, languageCode)}
                  </strong>
                </div>
                {canCheckout ? (
                  <Link
                    className="cart-bottom-dock-pay"
                    href={lp('/cart/checkout')}
                  >
                    {t('cart.goCheckout')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="cart-bottom-dock-pay"
                    disabled
                    aria-disabled="true"
                  >
                    {t('cart.goCheckout')}
                  </button>
                )}
              </div>
            ),
            dockPortal,
          )
        : null}

      {!narrow && recoReady && (
        <CartRecommendations
          products={filteredRecommendations}
          initialReviewStats={initialReviewStats}
        />
      )}
    </div>
  );
}
