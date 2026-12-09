import { redirect } from 'next/navigation';
import { getServerMarketSegment } from '@/lib/market/server-locale';

/** 国・地域管理页已下线，跳转到账户设置 */
export default async function UserLocalePage() {
  const market = await getServerMarketSegment();
  redirect(`/${market}/user/settings`);
}
