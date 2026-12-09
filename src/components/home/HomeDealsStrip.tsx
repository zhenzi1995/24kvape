'use client';

import { ProductCard } from '@/components/home/ProductCard';
import { useTranslation } from '@/i18n';
import type { LanguageCode } from '@/config/store.config';
import type { ProductListItem } from '@/lib/saleor/types';
import type { StorefrontOpsSettings } from '@/lib/storefront-ops';

/** 首页特价条：有划线价 / 运营活动的商品 */
export function HomeDealsStrip({
  products,
  ops,
}: {
  products: ProductListItem[];
  ops: StorefrontOpsSettings;
  lang: LanguageCode;
}) {
  const { t } = useTranslation();
  if (!products.length) return null;

  return (
    <section className="home-deals" aria-label={t('home.dealsTitle')}>
      <div className="home-deals-head">
        <span className="home-deals-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14">
            <path
              fill="currentColor"
              d="M13.2 2.4 7.1 12.1c-.3.5 0 1.2.6 1.2h4.1l-1.2 8.1c-.1.7.8 1.1 1.2.5l6.4-10.2c.3-.5 0-1.2-.6-1.2h-4.3l1.1-7.6c.1-.7-.8-1.1-1.2-.5z"
            />
          </svg>
        </span>
        <div className="home-deals-head-text">
          <h2 className="home-deals-title">{t('home.dealsTitle')}</h2>
          <p className="home-deals-sub">{t('home.dealsSub')}</p>
        </div>
      </div>
      <div className="home-deals-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            ops={ops}
            imagePriority={false}
          />
        ))}
      </div>
    </section>
  );
}
