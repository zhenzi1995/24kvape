import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { STORE_COUNTRIES } from '@/config/store.config';
import { getEnabledLocalMarketCodes } from '@/config/local-markets-runtime';
import {
  getServerLanguageCode,
  getServerMarketSegment,
} from '@/lib/market/server-locale';
import { localizePath } from '@/lib/market/market-path';
import { buildPageMetadata } from '@/lib/seo';
import { translate } from '@/i18n/translate';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
  title: `Stores | ${BRAND.name}`,
  description: `Choose your local ${BRAND.name} store for local stock, currency and delivery.`,
});
}

export default async function StoresPage() {
  const [lang, market] = await Promise.all([
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);
  const enabled = new Set(getEnabledLocalMarketCodes());
  const localStores = STORE_COUNTRIES.filter(
    (country) => country.code !== 'GLOBAL' && enabled.has(country.code),
  );

  return (
    <main className="stores-page">
      <header className="stores-hero">
        <p className="stores-eyebrow">{BRAND.name}</p>
        <h1>{translate(lang, 'stores.title')}</h1>
        <p>{translate(lang, 'stores.lead')}</p>
      </header>

      <section className="stores-grid" aria-label={translate(lang, 'stores.title')}>
        <Link className="store-card store-card--primary" href="/">
          <span className="store-card-region">{translate(lang, 'stores.hubRegion')}</span>
          <strong>{translate(lang, 'stores.hubName')}</strong>
          <span>{translate(lang, 'stores.hubBody')}</span>
          <span className="store-card-cta">{translate(lang, 'stores.visit')} →</span>
        </Link>

        {localStores.map((country) => (
          <Link
            className="store-card"
            href={`/${country.urlSegment}`}
            key={country.code}
          >
            <span className="store-card-region">
              {country.nameNative || country.name}
            </span>
            <strong>{country.name}</strong>
            <span>
              {country.currency} · {country.carrier.name}
            </span>
            <span className="store-card-cta">{translate(lang, 'stores.visit')} →</span>
          </Link>
        ))}
      </section>

      <section className="stores-note">
        <h2>{translate(lang, 'stores.noteTitle')}</h2>
        <p>{translate(lang, 'stores.noteBody')}</p>
        <p>
          <Link href={localizePath('/wholesale', market)}>
            {translate(lang, 'stores.wholesaleCta')}
          </Link>
        </p>
      </section>
    </main>
  );
}
