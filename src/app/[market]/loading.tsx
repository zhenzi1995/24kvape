import { HomeSectionsSkeleton } from '@/components/home/HomeSectionsSkeleton';

/**
 * 市场首页硬刷新：先出骨架，避免头尾之间长时间空白。
 * 子路由（集合/详情）有各自 loading，不会被这里挡住。
 */
export default function MarketLoading() {
  return <HomeSectionsSkeleton />;
}
