import type { CartItem } from '@/contexts/CartContext';
import { brandKey } from '@/config/brand';

export const ORDER_SUCCESS_STORAGE_KEY = brandKey('order-success');

export type OrderSuccessAddress = {
  firstName: string;
  lastName: string;
  streetAddress1: string;
  city: string;
  postalCode: string;
  country?: string;
  phone?: string;
};

export type OrderSuccessBankAccount = {
  accountName?: string;
  bankName?: string;
  accountNumber?: string;
  routingOrBic?: string | null;
  extraNote?: string | null;
};

export type OrderSuccessPaymentData = {
  amount?: number;
  currency?: string;
  transferReference?: string;
  instructions?: string | null;
  account?: OrderSuccessBankAccount | null;
};

export type OrderSuccessItem = {
  id: string;
  name: string;
  productName?: string;
  variantName?: string;
  quantity: number;
  amount: number;
  currency: string;
  imageUrl?: string | null;
};

export type OrderSuccessPayload = {
  orderNumber: string;
  paymentMethod?: string;
  paymentData?: OrderSuccessPaymentData | null;
  items: OrderSuccessItem[];
  subtotal: number;
  shipping?: number | null;
  total: number;
  currency: string;
  address?: OrderSuccessAddress | null;
};

export function cartItemsToSuccessItems(items: CartItem[]): OrderSuccessItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    productName: item.productName,
    variantName: item.variantName,
    quantity: item.quantity,
    amount: item.amount,
    currency: item.currency,
    imageUrl: item.imageUrl,
  }));
}

export function saveOrderSuccess(payload: OrderSuccessPayload): void {
  try {
    sessionStorage.setItem(ORDER_SUCCESS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export function readOrderSuccess(): OrderSuccessPayload | null {
  try {
    const raw = sessionStorage.getItem(ORDER_SUCCESS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OrderSuccessPayload;
  } catch {
    return null;
  }
}
