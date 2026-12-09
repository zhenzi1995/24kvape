import { permanentRedirect } from 'next/navigation';
import { getServerMarketSegment } from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';

/** /products 不是列表页；直接回到商城列表，避免 404。 */
export default async function ProductsRedirect() {
  const market = await getServerMarketSegment();
  permanentRedirect(localizePath('/shop', market));
}
