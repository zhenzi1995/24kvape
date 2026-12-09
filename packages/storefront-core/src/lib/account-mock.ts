export type OrderStatus =
  | 'pending_payment'
  | 'pending_shipment'
  | 'pending_receipt'
  | 'completed'
  | 'refund';

export interface OrderProduct {
  emoji: string;
  name: string;
  variant: string;
  quantity: number;
}

export interface MockOrder {
  id: string;
  status: OrderStatus;
  statusLabel: string;
  statusClass: 'state-pending' | 'state-done';
  amount: string;
  trackingNumbers: string[];
  products: OrderProduct[];
}

export interface MockReview {
  id: string;
  productName: string;
  emoji: string;
  rating: number;
  content: string;
  date: string;
}
