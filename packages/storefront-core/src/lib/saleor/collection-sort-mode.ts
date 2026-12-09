import {
  isAutoNavCollectionSlug,
  NAV_COLLECTION_SLUGS,
  type NavCollectionSlug,
} from '@/config/store.config';
import type { ProductGridSortMode } from '@/lib/catalog/product-grid-sort';

/** 集合页 ProductGrid 默认排序模式（与服务端 resolveNavCollectionProducts 一致） */
export function getCollectionGridSortMode(slug: string): ProductGridSortMode {
  if (!isAutoNavCollectionSlug(slug)) return 'preserve';

  switch (slug as NavCollectionSlug) {
    case NAV_COLLECTION_SLUGS.topRated:
      return 'top-rated';
    case NAV_COLLECTION_SLUGS.bestSellers:
      return 'best-sellers';
    case NAV_COLLECTION_SLUGS.localWarehouse:
      return 'best-sellers';
    default:
      return 'preserve';
  }
}
