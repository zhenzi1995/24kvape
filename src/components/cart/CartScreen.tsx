import { Suspense } from 'react';
import { CartView } from '@/components/cart/CartView';
import { CartHydratingSkeleton } from '@/components/cart/CartHydratingSkeleton';
import { getServerIsMobile } from '@/lib/runtime/server-device';
import '@/styles/cart.css';

/** index.css 已由市场 layout 引入，这里不再重复加载。首帧布局按服务端 UA，手机不再先出桌面结构。 */
export async function CartScreen({ mode }: { mode: 'items' | 'checkout' }) {
  const initialNarrow = await getServerIsMobile();
  return (
    <Suspense fallback={<CartHydratingSkeleton />}>
      <CartView mode={mode} initialNarrow={initialNarrow} />
    </Suspense>
  );
}
