import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { getServerLanguageCode, getServerMarketSegment } from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';
import { buildPageMetadata } from '@/lib/seo';
import { translate } from '@/i18n/translate';
import { WholesaleInquiryForm } from '@/components/wholesale/WholesaleInquiryForm';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
  title: `Wholesale & partnerships | ${BRAND.name}`,
  description: `Buy ${BRAND.name} products in volume, or partner with us as a brand or distributor.`,
});
}

const BENEFITS = [
  ['Direct source', 'Factory-direct supply with consistent batches and age verification.'],
  ['Regional warehouses', 'Stock in Europe and Asia keeps lead times predictable.'],
  ['MOQ that makes sense', 'Start with a realistic first order and scale by market.'],
  ['Support that replies', 'A named contact for pricing, samples, compliance and after-sales.'],
];

const STEPS = [
  ['01', 'Send your enquiry', 'Company, target market, categories and expected volume.'],
  ['02', 'Reply within 24h', 'We confirm fit, MOQ and next steps.'],
  ['03', 'Quote & samples', 'Pricing, shipping and sample options.'],
  ['04', 'First order', 'Production, QC and dispatch from the right warehouse.'],
];

export default async function WholesalePage() {
  const [lang, market] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);

  return (
    <main className="wholesale-page">
      <header className="wholesale-hero">
        <p className="wholesale-eyebrow">{translate(lang, 'nav.wholesale')}</p>
        <h1>Wholesale & brand partnerships</h1>
        <p>
          Buy {BRAND.name} products in volume, or work with us as a distributor or retail
          partner. Tell us your market and we will reply with a practical next step.
        </p>
        <div className="wholesale-hero-actions">
          <a className="wholesale-button" href="#wholesale-form">
            Start an enquiry
          </a>
          <a className="wholesale-button wholesale-button--ghost" href={`mailto:${BRAND.contact.email}`}>
            {BRAND.contact.email}
          </a>
        </div>
      </header>

      <section className="wholesale-benefits">
        {BENEFITS.map(([title, body]) => (
          <article key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <section className="wholesale-steps">
        <h2>How it works</h2>
        <div className="wholesale-steps-grid">
          {STEPS.map(([number, title, body]) => (
            <article key={number}>
              <span>{number}</span>
              <strong>{title}</strong>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wholesale-inquiry" id="wholesale-form">
        <div className="wholesale-inquiry-copy">
          <h2>Tell us what you need</h2>
          <p>
            We use this only to reply to your enquiry. For urgent questions, message us on
            WhatsApp or Telegram.
          </p>
          <div className="wholesale-contact-links">
            <a href={BRAND.contact.whatsapp} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a href={BRAND.contact.telegram} target="_blank" rel="noopener noreferrer">
              Telegram
            </a>
            <Link href={localizePath('/support', market)}>Support</Link>
          </div>
        </div>
        <WholesaleInquiryForm />
      </section>
    </main>
  );
}
