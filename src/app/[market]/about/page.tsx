import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';
import {
  getServerChannelSlug,
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { translate } from '@/i18n/translate';
import { localizePath } from '@/lib/market/market-path';
import { fetchProductsCached } from '@/lib/saleor/cached-queries';
import { ContentHero } from '@/components/content/ContentHero';
import { AboutProductMedia } from '@/components/content/AboutProductMedia';
import '@/styles/content-pages.css';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    titleKey: 'meta.aboutTitle',
    descriptionKey: 'meta.aboutDescription',
    pathSuffix: '/about',
  });
}

type Shot = { url: string; name: string };

function pickShots(
  products: Array<{ name: string; thumbnail?: { url?: string | null } | null }>,
  start: number,
  count: number,
): Shot[] {
  const withThumb = products.filter((p) => p.thumbnail?.url);
  if (withThumb.length === 0) return [];
  const out: Shot[] = [];
  for (let i = 0; i < count; i++) {
    const p = withThumb[(start + i) % withThumb.length];
    out.push({ url: p.thumbnail!.url!, name: p.name });
  }
  return out;
}

const BANDS = [
  {
    key: 'values' as const,
    imageSide: 'right' as const,
    tone: 'warm' as const,
    layout: 'hero' as const,
    offset: 0,
  },
  {
    key: 'culture' as const,
    imageSide: 'left' as const,
    tone: 'cream' as const,
    layout: 'stack' as const,
    offset: 3,
  },
  {
    key: 'ambition' as const,
    imageSide: 'right' as const,
    tone: 'ink' as const,
    layout: 'single' as const,
    offset: 6,
  },
];

export default async function AboutPage() {
  const [lang, market, channel] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
    getServerChannelSlug(),
  ]);
  const storeHref = localizePath('/shop', market);
  const supportHref = localizePath('/support', market);

  const { products } = await fetchProductsCached(24, undefined, channel);

  return (
    <section className="content-page about-page about-page--editorial">
      <ContentHero
        variant="about"
        eyebrow={translate(lang, 'about.eyebrow')}
        title={translate(lang, 'nav.aboutUs')}
        lead={translate(lang, 'about.lead')}
        image={{ src: '/home/home-banner-1-v34.png' }}
      />

      <div className="about-intro">
        <h2>{translate(lang, 'about.introTitle')}</h2>
        <p>{translate(lang, 'about.introBody')}</p>
      </div>

      {BANDS.map((band) => (
        <article
          key={band.key}
          className={`about-band about-band--${band.imageSide}`}
        >
          <div className="about-band-media about-band-media--product">
            <AboutProductMedia
              products={pickShots(products, band.offset, 3)}
              tone={band.tone}
              layout={band.layout}
            />
          </div>
          <div className="about-band-copy">
            <p className="about-band-label">
              {translate(lang, `about.${band.key}.label`)}
            </p>
            <h2>{translate(lang, `about.${band.key}.title`)}</h2>
            <p>{translate(lang, `about.${band.key}.body`)}</p>
          </div>
        </article>
      ))}

      <div className="about-pillars">
        <h2>{translate(lang, 'about.pillarsTitle')}</h2>
        <div className="content-grid content-grid--3">
          <article className="content-card content-card--quiet">
            <h3>{translate(lang, 'about.pillars.qualityTitle')}</h3>
            <p>{translate(lang, 'about.pillars.qualityBody')}</p>
          </article>
          <article className="content-card content-card--quiet">
            <h3>{translate(lang, 'about.pillars.localTitle')}</h3>
            <p>{translate(lang, 'about.pillars.localBody')}</p>
          </article>
          <article className="content-card content-card--quiet">
            <h3>{translate(lang, 'about.pillars.serviceTitle')}</h3>
            <p>{translate(lang, 'about.pillars.serviceBody')}</p>
          </article>
        </div>
      </div>

      <section className="about-cta">
        <h2>{translate(lang, 'about.ctaTitle')}</h2>
        <p>{translate(lang, 'about.ctaBody')}</p>
        <div className="content-hero-actions">
          <Link className="content-btn" href={storeHref}>
            {translate(lang, 'nav.vapeStore')}
          </Link>
          <Link className="content-btn content-btn--ghost" href={supportHref}>
            {translate(lang, 'nav.supportPage')}
          </Link>
        </div>
      </section>
    </section>
  );
}
