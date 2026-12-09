/** 首页盲盒 + 商品骨架（loading / Suspense 共用） */
import { FlashHeadSkeleton } from '@/components/home/FlashHeadSkeleton';

export function HomeSectionsSkeleton({
  productsOnly = false,
}: {
  productsOnly?: boolean;
}) {
  return (
    <div aria-busy aria-label="Loading">
      {!productsOnly ? (
        <section className="flash">
          <FlashHeadSkeleton />
          <div className="flash-list">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="flash-card flash-card-placeholder home-instant-skel-card"
              >
                <div className="flash-img collection-skel-img" />
                <div className="flash-price">
                  <span className="collection-skel-line short" />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <div className="product-grid home-instant-grid">
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            className="product-card-wrap collection-instant-card is-skeleton"
          >
            <div className="product-card">
              <div className="product-img collection-skel-img" />
              <div className="product-info">
                <span className="collection-skel-line" />
                <span className="collection-skel-line short" />
              </div>
            </div>
            <div className="product-card-foot">
              <div className="product-price">
                <span className="collection-skel-price" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
