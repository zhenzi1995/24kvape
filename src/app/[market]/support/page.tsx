import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';
import { getServerLanguageCode, getServerMarketSegment } from '@/lib/market/server-locale';
import { translate } from '@/i18n/translate';
import { localizePath } from '@/lib/market/market-path';
import { ContactSupportButton } from '@/components/contact/ContactSupportButton';
import { ContentHero } from '@/components/content/ContentHero';
import '@/styles/content-pages.css';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    titleKey: 'meta.supportTitle',
    descriptionKey: 'meta.supportDescription',
    pathSuffix: '/support',
  });
}

const FAQ_KEYS = [
  'shipping',
  'payment',
  'returns',
  'warranty',
] as const;

const GUIDE_KEYS = ['shipping', 'orders', 'safety'] as const;

export default async function SupportPage() {
  const [lang, market] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const privacyHref = localizePath('/policies/privacy', market);
  const termsHref = localizePath('/policies/terms', market);

  return (
    <section className="content-page support-page support-page--guide">
      <ContentHero
        variant="support"
        eyebrow={translate(lang, 'support.eyebrow')}
        title={translate(lang, 'nav.supportPage')}
        lead={translate(lang, 'support.lead')}
        image={{ src: '/home/home-banner-2-v33.png' }}
        actions={
          <>
            <ContactSupportButton label={translate(lang, 'support.chatCta')} />
            <Link className="content-btn content-btn--ghost" href={privacyHref}>
              {translate(lang, 'support.privacyLink')}
            </Link>
          </>
        }
      />

      <div className="support-intro">
        <h2>{translate(lang, 'support.introTitle')}</h2>
        <p>{translate(lang, 'support.introBody')}</p>
      </div>

      <div className="support-guide-grid">
        {GUIDE_KEYS.map((key) => (
          <article key={key} className="support-guide-card">
            <p className="support-guide-label">
              {translate(lang, `support.guide.${key}.label`)}
            </p>
            <h3>{translate(lang, `support.guide.${key}.title`)}</h3>
            <p>{translate(lang, `support.guide.${key}.body`)}</p>
          </article>
        ))}
      </div>

      <div className="content-grid">
        <article className="content-card content-card--accent">
          <p className="support-guide-label">
            {translate(lang, 'support.afterSalesLabel')}
          </p>
          <h2>{translate(lang, 'support.afterSalesTitle')}</h2>
          <p>{translate(lang, 'support.afterSalesBody')}</p>
          <ul className="content-list">
            <li>{translate(lang, 'support.afterSales1')}</li>
            <li>{translate(lang, 'support.afterSales2')}</li>
            <li>{translate(lang, 'support.afterSales3')}</li>
          </ul>
        </article>

      </div>

      <section className="content-faq">
        <h2>{translate(lang, 'support.faqTitle')}</h2>
        <p className="content-faq-lead">{translate(lang, 'support.faqLead')}</p>
        <div className="content-faq-list">
          {FAQ_KEYS.map((key) => (
            <details key={key} className="content-faq-item">
              <summary>{translate(lang, `support.faq.${key}.q`)}</summary>
              <p>{translate(lang, `support.faq.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="support-reach">
        <h2>{translate(lang, 'support.reachTitle')}</h2>
        <p>{translate(lang, 'support.reachBody')}</p>
        <ContactSupportButton label={translate(lang, 'support.chatCta')} />
      </section>

      <p className="content-legal">
        <Link href={termsHref}>{translate(lang, 'auth.terms')}</Link>
        {' · '}
        <Link href={privacyHref}>{translate(lang, 'auth.privacy')}</Link>
      </p>
    </section>
  );
}
