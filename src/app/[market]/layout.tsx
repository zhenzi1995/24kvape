import { notFound, redirect } from 'next/navigation';
import { headers } from 'next/headers';
import {
  isMarketSegmentEnabled,
  isValidMarketSegment,
} from '@/config/store.config';
import { getEnabledLocalMarketCodes } from '@/config/local-markets-runtime';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { PATHNAME_HEADER, stripMarketPrefix } from '@/lib/market/market-path';
import { getServerLanguageCode } from '@/lib/market/server-locale';
import { fetchStorefrontOpsSettings } from '@/lib/storefront-ops';
import { IS_STATIC_EXPORT } from '@/lib/static-export';
import '@/styles/index.css';

/**
 * 头尾只在此挂载一次：子路由切换不卸载 Header/Footer，避免白闪。
 * index.css 在 layout 常驻：详情软跳回首页时样式已就绪，避免短暂乱布局。
 */
export default async function MarketLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ market: string }>;
}) {
  const { market } = await params;
  if (!isValidMarketSegment(market)) {
    notFound();
  }

  // 拉取运营配置（含本地市场开关）；关闭的市场回国际站
  const ops = await fetchStorefrontOpsSettings();
  const enabledMarketCodes = getEnabledLocalMarketCodes();
  if (!isMarketSegmentEnabled(market)) {
    redirect('/');
  }

  // 静态打包：布局拿不到当前路径，顶栏在客户端用 usePathname 校正
  const rawPath = IS_STATIC_EXPORT
    ? `/${market}`
    : ((await headers()).get(PATHNAME_HEADER) ?? `/${market}`);
  const innerPath = stripMarketPrefix(rawPath);
  const initialLanguage = await getServerLanguageCode();

  return (
    <SiteLayout
      market={market}
      innerPath={innerPath}
      initialLanguage={initialLanguage}
      enabledMarketCodes={enabledMarketCodes}
      orderMin={ops.orderMin}
    >
      {children}
    </SiteLayout>
  );
}
