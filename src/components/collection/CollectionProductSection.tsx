import { ProductGrid } from '@/components/home/ProductGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { resolveNavCollectionProductsCached } from '@/lib/saleor/cached-queries';
import { getCollectionGridSortMode } from '@/lib/saleor/collection-sort-mode';
import { translate } from '@/i18n/translate';
import { localizePath } from '@/lib/market/market-path';
import { absoluteUrl } from '@/lib/seo/constants';
import { buildCollectionJsonLd } from '@/lib/seo/json-ld';
import { COLLECTION_MAX_PRODUCTS } from '@/config/pagination.config';
import type { ChannelSlug } from '@/config/store.config';
import type { LanguageCode } from '@/config/store.config';

/** 集合页商品网格：服务端一次加载，避免 Suspense 骨架替换 CLS */
export async function CollectionProductSection({
  slug,
  channel,
  lang,
  label,
  saleorName: _saleorName,
  hasCollectionMeta: _hasCollectionMeta,
  market,
}: {
  slug: string;
  channel: ChannelSlug;
  lang: LanguageCode;
  label: string;
  saleorName: string;
  hasCollectionMeta: boolean;
  market: string;
}) {
  const { collection, products, autoSorted, reviewStats } =
    await resolveNavCollectionProductsCached(slug, channel, COLLECTION_MAX_PRODUCTS);

  if (products.length === 0) {
    return (
      <div className="search-empty">
        <p>{translate(lang, 'home.empty')}</p>
      </div>
    );
  }

  const collectionPath = localizePath(`/collections/${slug}`, market);
  const description =
    collection?.description ??
    translate(lang, 'meta.collectionDescription', { name: label });

  return (
    <>
      <JsonLd
        data={buildCollectionJsonLd({
          name: label,
          description,
          url: absoluteUrl(collectionPath),
          products: products.slice(0, 24).map((p) => ({
            name: p.name,
            url: absoluteUrl(localizePath(`/products/${p.slug}`, market)),
            image: p.thumbnail?.url,
          })),
        })}
      />
      <ProductGrid
        products={products}
        variant="collection"
        defaultSortMode={autoSorted ? 'preserve' : getCollectionGridSortMode(slug)}
        defaultSortLabel={autoSorted ? label : undefined}
        initialReviewStats={reviewStats}
      />
    </>
  );
}
