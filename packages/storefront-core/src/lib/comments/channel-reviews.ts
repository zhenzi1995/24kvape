import { fetchChannelComments, fetchProductComments } from '@/lib/comments/client';
import { mapCommentToDisplay } from '@/lib/comments/format';
import { getProductSku } from '@/lib/comments/product-sku';
import type { CommentItem } from '@/lib/comments/types';
import type { LanguageCode } from '@/config/store.config';
import type { ProductListItem } from '@/lib/saleor/types';
import { isContentEngineEnabled } from '@/lib/content/client';
import { fetchProductReviewPage } from '@/lib/content/engine';

export type HomeReviewWallItem = {
  id: string;
  name: string;
  meta: string;
  stars: number;
  text: string;
  productName?: string;
  productHref?: string;
};

function toWallItem(
  item: CommentItem,
  languageCode: LanguageCode,
  bySku: Map<string, { name: string; slug: string }>,
): HomeReviewWallItem | null {
  const text = item.content?.trim();
  if (!text) return null;
  const display = mapCommentToDisplay(item, languageCode);
  const product = item.product_sku ? bySku.get(item.product_sku) : undefined;
  return {
    id: display.id || `${item.date_created}-${item.user_id}`,
    name: display.name,
    meta: display.meta,
    stars: display.stars,
    text,
    productName: product?.name,
    productHref: product ? `/products/${product.slug}` : undefined,
  };
}

/** 当前渠道最近评论；渠道接口不可用时按首页商品 SKU 回退 */
export async function loadHomeReviewWall(
  channel: string,
  products: ProductListItem[],
  languageCode: LanguageCode,
): Promise<HomeReviewWallItem[]> {
  const bySku = new Map<string, { name: string; slug: string }>();
  for (const p of products) {
    const sku = getProductSku(p);
    if (sku) bySku.set(sku, { name: p.name, slug: p.slug });
  }

  const unique = new Map<string, HomeReviewWallItem>();

  const push = (raw: CommentItem[]) => {
    for (const item of raw) {
      const mapped = toWallItem(item, languageCode, bySku);
      if (!mapped) continue;
      unique.set(mapped.id, mapped);
    }
  };

  try {
    if (isContentEngineEnabled()) {
      const page = await fetchProductReviewPage({
        channel,
        page: 1,
        pageSize: 24,
      });
      push(page.items);
    } else {
      const page = await fetchChannelComments(channel, { page: 1, pageSize: 24 });
      push(page.items);
    }
  } catch {
    const skus = [...bySku.keys()].slice(0, 8);
    const pages = await Promise.all(
      skus.map((sku) =>
        (isContentEngineEnabled()
          ? fetchProductReviewPage({ channel, productSku: sku, page: 1, pageSize: 2 })
          : fetchProductComments(channel, sku, { page: 1, pageSize: 2 })
        ).catch(() => null),
      ),
    );
    for (const page of pages) {
      if (page?.items) push(page.items);
    }
  }

  return [...unique.values()].slice(0, 16);
}
