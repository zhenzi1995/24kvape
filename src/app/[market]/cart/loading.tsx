import { CartHydratingSkeleton } from '@/components/cart/CartHydratingSkeleton';
import '@/styles/cart.css';

/** 点购物车立刻出骨架，避免只见头尾 */
export default function CartLoading() {
  return <CartHydratingSkeleton />;
}
