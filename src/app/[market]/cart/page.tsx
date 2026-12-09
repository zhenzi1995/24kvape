import { CartScreen } from '@/components/cart/CartScreen';

/** 购物车数据在客户端 CartContext，不再阻塞等 SSR 推荐商品 */
export default function CartPage() {
  return <CartScreen mode="items" />;
}
