import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';
import { getServerLanguageCode } from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';
import { translate } from '@/i18n/translate';
import { ContactSupportButton } from '@/components/contact/ContactSupportButton';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildFaqPageJsonLd } from '@/lib/seo/json-ld';
import { getPolicyDoc, type PolicySlug } from '@/lib/seo/policies';
import '@/styles/policy.css';
import { BRAND } from '@/config/brand';

interface PageProps {
  params: Promise<{ slug: string; market: string }>;
}

/** 政策页按 cookie 语言渲染，不可 SSG（否则 cookies() 触发 DYNAMIC_SERVER_USAGE → 500） */
export const dynamic = 'force-dynamic';

const RELATED: PolicySlug[] = [
  'privacy',
  'terms',
  'health-privacy',
  'returns',
  'shipping',
  'faq',
  'about',
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getServerLanguageCode();
  const doc = getPolicyDoc(slug, lang);
  const isFaq = slug === 'faq';
  return buildPageMetadata({
    title: doc
      ? `${isFaq ? translate(lang, 'footer.link.helpCenter') : doc.title} | ${BRAND.name}`
      : `Policy | ${BRAND.name}`,
    description: doc?.description ?? `${BRAND.name} store policies.`,
    pathSuffix: `/policies/${slug}`,
  });
}

export default async function PolicyPage({ params }: PageProps) {
  const { slug, market } = await params;
  const lang = await getServerLanguageCode();
  const doc = getPolicyDoc(slug, lang);
  const contactLabel = translate(lang, 'tips.contactUs');

  if (!doc) {
    return (
      <section className="policy-page" suppressHydrationWarning>
        <h1 suppressHydrationWarning>Policy</h1>
        <p suppressHydrationWarning>
          This policy page is being updated. Please contact {BRAND.name} support.
        </p>
        <p>
          <ContactSupportButton label={contactLabel} />
        </p>
      </section>
    );
  }

  const isFaq = slug === 'faq';
  const pageTitle = isFaq
    ? translate(lang, 'footer.link.helpCenter')
    : doc.title;

  return (
    <article className="policy-page" suppressHydrationWarning>
      {isFaq ? (
        <JsonLd
          data={buildFaqPageJsonLd(
            doc.sections.map((s) => ({
              question: s.heading,
              answer: [...(s.paragraphs ?? []), ...(s.list ?? [])].join(' '),
            })),
          )}
        />
      ) : null}
      <h1 suppressHydrationWarning>{pageTitle}</h1>
      <p className="policy-lead" suppressHydrationWarning>
        {doc.description}
      </p>

      {isFaq ? (
        <div className="policy-faq-list">
          {doc.sections.map((section, i) => (
            <details key={`faq-${i}`} className="policy-faq-item">
              <summary>{section.heading}</summary>
              {section.paragraphs?.map((p, j) => (
                <p key={`faq-${i}-p-${j}`}>{p}</p>
              ))}
              {section.list ? (
                <ul>
                  {section.list.map((item, j) => (
                    <li key={`faq-${i}-li-${j}`}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </details>
          ))}
        </div>
      ) : (
        doc.sections.map((section, i) => (
          <section key={`sec-${i}`} className="policy-section">
            <h2 suppressHydrationWarning>{section.heading}</h2>
            {section.paragraphs?.map((p, j) => (
              <p key={`sec-${i}-p-${j}`} suppressHydrationWarning>
                {p}
              </p>
            ))}
            {section.list ? (
              <ul>
                {section.list.map((item, j) => (
                  <li key={`sec-${i}-li-${j}`} suppressHydrationWarning>
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))
      )}

      <nav className="policy-nav" aria-label="Related policies">
        {RELATED.filter((s) => s !== slug).map((s) => {
          const related = getPolicyDoc(s, lang);
          if (!related) return null;
          const label =
            s === 'faq'
              ? translate(lang, 'footer.link.helpCenter')
              : related.title;
          return (
            <Link key={s} href={localizePath(`/policies/${s}`, market)}>
              {label}
            </Link>
          );
        })}
      </nav>
      <p>
        <ContactSupportButton label={contactLabel} />
      </p>
    </article>
  );
}
