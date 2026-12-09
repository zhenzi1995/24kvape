import { api } from '@/sdk';
import type { NavCollectionItem } from '@/lib/saleor/queries';

let navCache: NavCollectionItem[] | null = null;
let navFetchPromise: Promise<NavCollectionItem[] | null> | null = null;

/** 预热顶部导航系列（全站只请求一次） */
export function prefetchNavCollections(): Promise<NavCollectionItem[] | null> {
  if (navCache) return Promise.resolve(navCache);
  navFetchPromise ??= api.catalog
    .navCollections()
    .then((items) => {
      if (items?.length) navCache = items;
      return navCache;
    })
    .finally(() => {
      navFetchPromise = null;
    });
  return navFetchPromise;
}
