import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { translate } from '@/i18n/translate';
import { getServerMarketSegment } from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';
import type { LanguageCode } from '@/config/store.config';

/** 聚合站首页：海报下面先讲品牌，再进商品。 */
export async function HomeBrandIntro({ lang }: { lang: LanguageCode }) {
  const market = await getServerMarketSegment();
  const title = translate(lang, 'about.introTitle');
  const lead = translate(lang, 'about.lead', { brand: BRAND.name });
  const storeLabel = translate(lang, 'nav.vapeStore');
  const aboutLabel = translate(lang, 'nav.aboutUs');

  return (
    <section className="home-brand-intro">
      <div className="home-brand-intro-copy">
        <p className="home-brand-intro-eyebrow">{BRAND.name}</p>
        <h2 className="home-brand-intro-title">{title}</h2>
        <p className="home-brand-intro-lead">{lead}</p>
        <div className="home-brand-intro-actions">
          <Link className="home-brand-intro-primary" href={localizePath('/shop', market)}>
            {storeLabel}
          </Link>
          <Link className="home-brand-intro-secondary" href={localizePath('/about', market)}>
            {aboutLabel}
          </Link>
        </div>
      </div>
      <div className="home-brand-intro-mark" aria-hidden="true">
        <span>24</span>
        <small>K VAPE</small>
      </div>
    </section>
  );
}
