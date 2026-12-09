import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { ContactSupportButton } from '@/components/contact/ContactSupportButton';
import { getServerLanguageCode } from '@/lib/market/server-locale';
import { translate } from '@/i18n/translate';
import '@/styles/policy.css';
import { BRAND } from '@/config/brand';

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLanguageCode();
  return buildPageMetadata({
    title: `${translate(lang, 'tips.contactUs')} | ${BRAND.name}`,
    description: translate(lang, 'tips.support'),
    pathSuffix: '/contact',
  });
}

/** 联系页：客服按需打开 Chatwoot */
export default async function ContactPage() {
  const lang = await getServerLanguageCode();
  const contactLabel = translate(lang, 'tips.contactUs');
  return (
    <section className="policy-page" suppressHydrationWarning>
      <h1 suppressHydrationWarning>{contactLabel}</h1>
      <p suppressHydrationWarning>{translate(lang, 'tips.support')}</p>
      <ContactSupportButton label={contactLabel} />
    </section>
  );
}
