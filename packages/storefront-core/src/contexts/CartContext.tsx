'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api } from '@/sdk';
import { useLocale } from '@/contexts/LocaleContext';
import { translate } from '@/i18n/translate';
import { StatusToast } from '@/components/ui/StatusToast';
import { useTimedToast } from '@/hooks/useTimedToast';
import { clampQuantity, getOrderMin, meetsOrderMin, QTY_PICK_MIN } from '@/lib/cart/quantity';
import {
  isCartItemOnChannel,
  markCartItemUnavailableOnChannel,
} from '@/lib/cart/cart-channel';
import { remapCartItemToProduct } from '@/lib/cart/cart-remap';
import type { QuickAddProduct } from '@/lib/saleor/product-quick-add';
import { brandKey } from '@/config/brand';

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  productName?: string;
  variantName?: string;
  amount: number;
  currency: string;
  quantity: number;
  variantId?: string;
  emoji?: string;
  bg?: string;
  imageUrl?: string | null;
  /** 无货预售：结账仍可下单，前台展示预售提示 */
  presale?: boolean;
  /** 商品实际所属 Saleor 渠道（全球站聚合后用于结账） */
  sourceChannel?: string;
}

interface AddCartInput {
  id: string;
  slug: string;
  name: string;
  productName?: string;
  variantName?: string;
  amount: number;
  currency: string;
  quantity?: number;
  variantId?: string;
  emoji?: string;
  bg?: string;
  imageUrl?: string | null;
  presale?: boolean;
  sourceChannel?: string;
  /** 为 true 时不显示全局加购 toast（详情页自有提示） */
  silent?: boolean;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  hydrated: boolean;
  addItem: (item: AddCartInput) => void;
  removeItem: (id: string) => void;
  removeItems: (ids: string[]) => void;
  updateQuantity: (id: string, quantity: number) => void;
  /** 按行 id 同步预售标记（仓存刷新） */
  syncPresaleFlags: (flags: Record<string, boolean>) => void;
  clearCart: () => void;
  toggleSelect: (id: string) => void;
  toggleSelectAll: (selected: boolean) => void;
  selectedIds: Set<string>;
  selectedItems: CartItem[];
}

const STORAGE_KEY = brandKey('cart');
const SELECT_KEY = brandKey('cart-selected');

const CartContext = createContext<CartContextValue | null>(null);

function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CartItem[];
  } catch {
    return [];
  }
}

function readSelected(ids: string[]): Set<string> {
  if (typeof window === 'undefined') return new Set(ids);
  try {
    const raw = localStorage.getItem(SELECT_KEY);
    if (!raw) return new Set(ids);
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed.filter((id) => ids.includes(id)));
  } catch {
    return new Set(ids);
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { languageCode, channelSlug } = useLocale();
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const cartToast = useTimedToast();
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const remappingRef = useRef(false);

  useEffect(() => {
    const stored = readCart().map((i) => ({
      ...i,
      quantity: clampQuantity(i.quantity),
    }));
    setItems(stored);
    // 只默认勾选「属于当前渠道」的行，跨渠道旧货不参与结算
    const selectable = stored
      .filter((i) => isCartItemOnChannel(i, channelSlug))
      .map((i) => i.id);
    setSelectedIds(readSelected(selectable));
    setHydrated(true);
    // 仅首屏；切渠道后由下方 effect 取消勾选错渠商品 / 尝试改写到新渠道
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    localStorage.setItem(SELECT_KEY, JSON.stringify([...selectedIds]));
  }, [items, selectedIds, hydrated]);

  // 切渠道 / 进购物车：按当前渠道严格校验每一行；有货则改写，没有则置灰且不可结算
  useEffect(() => {
    if (!hydrated || remappingRef.current) return;
    const snapshot = itemsRef.current;
    if (snapshot.length === 0) return;

    let cancelled = false;
    remappingRef.current = true;
    void (async () => {
      const resolved = await Promise.all(
        snapshot.map(async (item) => {
          try {
            const data = await api.catalog.quickAdd(item.slug, {
              channel: channelSlug,
              strict: true,
            });
            const product: QuickAddProduct | null = data?.product ?? null;
            if (
              product?.sourceChannel &&
              !isCartItemOnChannel(
                { sourceChannel: product.sourceChannel },
                channelSlug,
              )
            ) {
              return { itemId: item.id, product: null };
            }
            return { itemId: item.id, product };
          } catch {
            return { itemId: item.id, product: null };
          }
        }),
      );
      if (cancelled) {
        remappingRef.current = false;
        return;
      }

      const byId = new Map(resolved.map((r) => [r.itemId, r.product]));
      const nextItems: CartItem[] = [];
      for (const item of snapshot) {
        const product = byId.get(item.id) ?? null;
        if (product) {
          const remapped = remapCartItemToProduct(item, product, channelSlug);
          const existing = nextItems.find((i) => i.id === remapped.id);
          if (existing) {
            existing.quantity += remapped.quantity;
          } else {
            nextItems.push(remapped);
          }
          continue;
        }
        nextItems.push({
          ...item,
          sourceChannel: markCartItemUnavailableOnChannel(item, channelSlug),
        });
      }

      setItems(nextItems);
      setSelectedIds((prev) => {
        const next = new Set<string>();
        for (const id of prev) {
          const row = nextItems.find((i) => i.id === id);
          if (row && isCartItemOnChannel(row, channelSlug)) next.add(id);
        }
        for (const r of resolved) {
          if (!r.product) continue;
          const old = snapshot.find((i) => i.id === r.itemId);
          if (!old || !prev.has(old.id)) continue;
          next.add(remapCartItemToProduct(old, r.product, channelSlug).id);
        }
        return next;
      });
      remappingRef.current = false;
    })();

    return () => {
      cancelled = true;
      remappingRef.current = false;
    };
  }, [channelSlug, hydrated]);

  const addItem = useCallback((input: AddCartInput) => {
    const qty = clampQuantity(input.quantity ?? QTY_PICK_MIN);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === input.id);
      if (existing) {
        return prev.map((i) =>
          i.id === input.id
            ? {
                ...i,
                quantity: clampQuantity(i.quantity + qty),
                // 以本次加购库存状态为准，有货行不保留缺货标记
                presale: Boolean(input.presale),
                sourceChannel: input.sourceChannel ?? i.sourceChannel,
              }
            : i,
        );
      }
      return [
        ...prev,
        {
          id: input.id,
          slug: input.slug,
          name: input.name,
          productName: input.productName,
          variantName: input.variantName,
          amount: input.amount,
          currency: input.currency,
          quantity: qty,
          variantId: input.variantId,
          emoji: input.emoji,
          bg: input.bg,
          imageUrl: input.imageUrl,
          presale: input.presale,
          sourceChannel: input.sourceChannel,
        },
      ];
    });
    setSelectedIds((prev) => new Set([...prev, input.id]));
    if (!input.silent) {
      cartToast.show(
        translate(languageCode, 'cart.addedToastQty', {
          name: input.productName ?? input.name,
          qty,
        }),
      );
    }
  }, [languageCode, cartToast]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const removeItems = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setItems((prev) => {
      // 未水合时 prev 为空：直接从 localStorage 过滤并写回，避免成功页清车被随后 hydrate 覆盖
      const source = prev.length > 0 ? prev : readCart();
      const next = source.filter((i) => !idSet.has(i.id));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      try {
        localStorage.setItem(SELECT_KEY, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    const next = clampQuantity(quantity);
    setItems((prev) => {
      const updated = prev.map((i) => (i.id === id ? { ...i, quantity: next } : i));
      const totalQty = updated.reduce((n, i) => n + i.quantity, 0);
      // 整单合计不足起售才提醒；单行可 1 件（国际站走批发起订量）
      if (!meetsOrderMin(totalQty, channelSlug)) {
        Promise.resolve().then(() => {
          cartToast.show(
            translate(languageCode, 'cart.minQtyToast', {
              qty: getOrderMin(channelSlug),
            }),
          );
        });
      }
      return updated;
    });
  }, [cartToast, languageCode, channelSlug]);

  const syncPresaleFlags = useCallback((flags: Record<string, boolean>) => {
    const keys = Object.keys(flags);
    if (keys.length === 0) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (!(item.id in flags)) return item;
        const presale = Boolean(flags[item.id]);
        if (Boolean(item.presale) === presale) return item;
        changed = true;
        return { ...item, presale };
      });
      return changed ? next : prev;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setSelectedIds(new Set());
  }, []);

  const toggleSelect = useCallback(
    (id: string) => {
      setSelectedIds((prev) => {
        const item = items.find((i) => i.id === id);
        // 跨渠道商品不可勾选
        if (item && !isCartItemOnChannel(item, channelSlug)) return prev;
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [items, channelSlug],
  );

  const toggleSelectAll = useCallback(
    (selected: boolean) => {
      if (selected) {
        setSelectedIds(
          new Set(
            items
              .filter((i) => isCartItemOnChannel(i, channelSlug))
              .map((i) => i.id),
          ),
        );
      } else {
        setSelectedIds(new Set());
      }
    },
    [items, channelSlug],
  );

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  const selectedItems = useMemo(
    () =>
      items.filter(
        (i) =>
          selectedIds.has(i.id) && isCartItemOnChannel(i, channelSlug),
      ),
    [items, selectedIds, channelSlug],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      hydrated,
      addItem,
      removeItem,
      removeItems,
      updateQuantity,
      syncPresaleFlags,
      clearCart,
      toggleSelect,
      toggleSelectAll,
      selectedIds,
      selectedItems,
    }),
    [
      items,
      itemCount,
      hydrated,
      addItem,
      removeItem,
      removeItems,
      updateQuantity,
      syncPresaleFlags,
      clearCart,
      toggleSelect,
      toggleSelectAll,
      selectedIds,
      selectedItems,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <StatusToast message={cartToast.message} />
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
