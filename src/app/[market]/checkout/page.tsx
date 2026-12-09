import { redirect } from 'next/navigation';
import { localizePath } from '@/lib/market/market-path';
import { getServerChannelSlug } from '@/lib/market/server-locale';

interface CheckoutPageProps {
  params: Promise<{ market: string }>;
}

/** 结账流程已整合到购物车页，避免重复加载 CheckoutView */
export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { market } = await params;
  await getServerChannelSlug();
  redirect(localizePath('/cart', market));
}
