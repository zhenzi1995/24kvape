import type { Metadata } from 'next';
import { SearchResultsClient } from '@/components/search/SearchResultsClient';
import { buildPageMetadata } from '@/lib/seo';
/* index.css 已由 market layout 引入 */

// 搜索页是 noindex 的静态壳：关键词在浏览器里读 ?q= 后查询
export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    titleKey: 'meta.searchTitle',
    descriptionKey: 'meta.searchDescription',
    pathSuffix: '/search',
    noIndex: true,
  });
}

export default function SearchPage() {
  return <SearchResultsClient />;
}
