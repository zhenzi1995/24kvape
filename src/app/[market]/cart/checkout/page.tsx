import { CartScreen } from '@/components/cart/CartScreen';

/** 手机端结算页。桌面仍展示完整购物车。 */
export default function CartCheckoutPage() {
  return <CartScreen mode="checkout" />;
}
