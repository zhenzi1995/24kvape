'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getLocalMarketCountries,
  getLocalMarketCountry,
  marketSegmentFromChannelSlug,
  type CountryConfig,
} from '@/config/store.config';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { translateCountryName } from '@/i18n/translate';
import { localizePath } from '@/lib/market/market-path';
import { COUNTRY_DIAL_CODE, parsePhoneNumber } from '@/lib/phone-dial-codes';
import { useConfirmRegionSwitch } from '@/hooks/useConfirmRegionSwitch';
import { api } from '@/sdk';

/** 区号 → 有本地站的国家（+48→PL、+36→HU、+81→JP） */
const DIAL_TO_LOCAL: Record<string, string> = Object.fromEntries(
  getLocalMarketCountries().map((c) => [COUNTRY_DIAL_CODE[c.code], c.code]),
);

/** 从已填电话推断本地站国家（国际站结账用） */
export function localMarketFromPhone(phone: string): CountryConfig | null {
  const trimmed = phone?.trim();
  if (!trimmed) return null;
  const { dialCode } = parsePhoneNumber(trimmed);
  const code = DIAL_TO_LOCAL[dialCode];
  return code ? getLocalMarketCountry(code) ?? null : null;
}

function marketHref(country: CountryConfig): string {
  return localizePath('/', marketSegmentFromChannelSlug(country.channelSlug));
}

/**
 * 国际站 → 本地站一键入口（直接跳转；错渠道车内商品置灰，不清空）。
 * preferred：按地址国家 / 电话区号 / IP 推断出的优先国家。
 */
export function LocalMarketSwitch({
  preferredCountryCode,
  compact = false,
  note,
}: {
  preferredCountryCode?: string | null;
  compact?: boolean;
  note?: string;
}) {
  const { channelSlug, languageCode } = useLocale();
  const { t } = useTranslation();
  const { requestSwitch } = useConfirmRegionSwitch();
  const [geoCode, setGeoCode] = useState<string | null>(null);

  useEffect(() => {
    if (channelSlug !== 'hub-market') return;
    if (preferredCountryCode) return;
    let cancelled = false;
    void api.geo.country().then(({ countryCode }) => {
      if (cancelled || !countryCode) return;
      if (getLocalMarketCountry(countryCode)) setGeoCode(countryCode);
    });
    return () => {
      cancelled = true;
    };
  }, [channelSlug, preferredCountryCode]);

  const locals = useMemo(() => getLocalMarketCountries(), []);
  const preferredCode = (
    preferredCountryCode ||
    geoCode ||
    ''
  ).toUpperCase();
  const preferred = locals.find((c) => c.code === preferredCode) ?? null;

  if (channelSlug !== 'hub-market' || locals.length === 0) {
    return null;
  }

  const others = preferred
    ? locals.filter((c) => c.code !== preferred.code)
    : [];

  return (
    <div
      className={`local-market-switch${compact ? ' is-compact' : ''}${preferred ? '' : ' is-equal'}`}
      role="region"
      aria-label={t('cart.globalMinQtyNote')}
    >
      {note ? <p className="local-market-switch-note">{note}</p> : null}
      {preferred ? (
        <>
          <button
            type="button"
            className="local-market-switch-primary"
            onClick={() => requestSwitch(preferred.code)}
          >
            {t('pay.goLocalMarket', {
              country: translateCountryName(languageCode, preferred),
            })}
          </button>
          {others.length > 0 ? (
            <div className="local-market-switch-others">
              {others.map((c) => (
                <a
                  key={c.code}
                  className="local-market-switch-link"
                  href={marketHref(c)}
                  onClick={(e) => {
                    e.preventDefault();
                    requestSwitch(c.code);
                  }}
                >
                  {translateCountryName(languageCode, c)}
                </a>
              ))}
            </div>
          ) : null}
        </>
      ) : (
        /* 无明确目标国时：轻量描边入口，避免三个大橙按钮抢主 CTA */
        <div className="local-market-switch-grid">
          {locals.map((c) => (
            <button
              key={c.code}
              type="button"
              className="local-market-switch-chip"
              onClick={() => requestSwitch(c.code)}
            >
              {translateCountryName(languageCode, c)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
