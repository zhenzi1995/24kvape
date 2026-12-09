/** 集合页路由切换/硬刷新时的即时骨架，避免只见头尾空白 */
export default function CollectionLoading() {
  return (
    <section className="search-page collection-page" aria-busy aria-label="Loading">
      <div className="search-page-head search-page-head--inline">
        <h1 className="collection-instant-title-skel">&nbsp;</h1>
      </div>
      <div className="product-grid collection-instant-grid">
        {Array.from({ length: 12 }, (_, i) => (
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
    </section>
  );
}
