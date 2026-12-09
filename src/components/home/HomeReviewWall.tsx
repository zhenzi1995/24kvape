import Link from 'next/link';
import { StarRating } from '@/components/ui/StarRating';
import { translate } from '@/i18n/translate';
import { localizePath } from '@/lib/market/market-path';
import { getServerMarketSegment } from '@/lib/market/server-locale';
import type { LanguageCode } from '@/config/store.config';
import type { HomeReviewWallItem } from '@/lib/comments/channel-reviews';

/** 首页评论墙：服务端渲染，走 CSS 滚动，避免热更新把客户端模块打成 undefined */
export async function HomeReviewWall({
  items,
  lang,
}: {
  items: HomeReviewWallItem[];
  lang: LanguageCode;
}) {
  if (items.length === 0) return null;

  const market = await getServerMarketSegment();
  const loop = items.length > 2 ? [...items, ...items] : items;
  const title = translate(lang, 'home.reviewWallTitle');

  return (
    <section className="review-wall" aria-label={title}>
      <h2 className="review-wall-title">{title}</h2>
      <div className="review-wall-viewport">
        <div className={`review-wall-track${items.length > 2 ? ' is-loop' : ''}`}>
          {loop.map((item, i) => {
            const inner = (
              <>
                <div className="review-wall-head">
                  <span className="review-wall-name">{item.name}</span>
                  <StarRating count={item.stars} />
                </div>
                {item.productName ? (
                  <p className="review-wall-product">{item.productName}</p>
                ) : null}
                <p className="review-wall-text">{item.text}</p>
                <p className="review-wall-meta">{item.meta}</p>
              </>
            );
            const key = `${item.id}-${i}`;
            if (item.productHref) {
              return (
                <Link
                  key={key}
                  className="review-wall-card"
                  href={localizePath(item.productHref, market)}
                >
                  {inner}
                </Link>
              );
            }
            return (
              <article key={key} className="review-wall-card">
                {inner}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
