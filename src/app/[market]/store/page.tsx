import { permanentRedirect } from 'next/navigation';
import { getServerMarketSegment } from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';

/** 旧 /store 永久跳到 /shop，保留本地站前缀。 */
export default async function StoreRedirect() {
  const market = await getServerMarketSegment();
  permanentRedirect(localizePath('/shop', market));
}
