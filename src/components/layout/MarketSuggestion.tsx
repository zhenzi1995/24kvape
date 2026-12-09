'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getLocalMarketCountry, type CountryConfig } from '@/config/store.config';
import { useLocale } from '@/contexts/LocaleContext';
import { useTranslation } from '@/i18n';
import { translate, translateCountryName } from '@/i18n/translate';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { getRegion } from '@/lib/locale';
import {
  dismissMarketSuggestion,
  isMarketSuggestionDismissed,
} from '@/lib/market/market-suggestion';
import { localMarketFromTimezone } from '@/lib/market/geo-local-market';
import { CountryFlag } from '@/components/locale/CountryFlag';
import { api } from '@/sdk';

/** 等隐私确认弹窗收起后再出现，避免两个浮层叠在一起 */
const SHOW_DELAY_MS = 600;
const POLL_MS = 400;

/**
 * 国际站进站推荐：按访客 IP（失败则用时区）建议切到本地站。
 * UI 对齐隐私确认：手机底部抽屉 / 桌面居中卡。
 * 点「去本地站」直接跳转，不再二次确认弹框。
 */
export function MarketSuggestion() {
  const { channelSlug, hydrated, setRegion } = useLocale();
  const { t, languageCode } = useTranslation();
  const pathname = usePathname();
  const [target, setTarget] = useState<CountryConfig | null>(null);
  const [visible, setVisible] = useState(false);

  const inner = stripMarketPrefix(pathname ?? '/');
  const onAccountPage = inner.startsWith('/user');

  useEffect(() => {
    if (!hydrated || channelSlug !== 'hub-market') return;
    if (isMarketSuggestionDismissed()) return;

    let cancelled = false;
    const applyCode = (code: string | null | undefined) => {
      if (cancelled || !code) return false;
      const local = getLocalMarketCountry(code);
      if (!local) return false;
      setTarget(local);
      return true;
    };

    void api.geo.country().then(({ countryCode, detected }) => {
      if (cancelled) return;
      if (applyCode(countryCode)) return;
      if (applyCode(detected)) return;
      applyCode(localMarketFromTimezone()?.code);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, channelSlug]);

  useEffect(() => {
    if (!target) return;
    let poll: number | undefined;
    const tryShow = () => {
      if (document.querySelector('.privacy-consent')) return false;
      window.dispatchEvent(new Event('24kvape-close-nav-drawer'));
      setVisible(true);
      return true;
    };
    const start = window.setTimeout(() => {
      if (tryShow()) return;
      poll = window.setInterval(() => {
        if (tryShow() && poll !== undefined) window.clearInterval(poll);
      }, POLL_MS);
    }, SHOW_DELAY_MS);
    return () => {
      window.clearTimeout(start);
      if (poll !== undefined) window.clearInterval(poll);
    };
  }, [target]);

  const close = () => {
    dismissMarketSuggestion();
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible || !target || channelSlug !== 'hub-market' || onAccountPage) {
    return null;
  }

  const countryName = translateCountryName(languageCode, target);
  const localLang = target.defaultLanguage;
  const showLocalLine = localLang !== languageCode;
  const localName = translateCountryName(localLang, target);

  return (
    <div
      className="market-suggest"
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-suggest-title"
    >
      <div className="market-suggest-scrim" aria-hidden="true" onClick={close} />
      <div className="market-suggest-card">
        <button
          type="button"
          className="market-suggest-close"
          onClick={close}
          aria-label={t('marketSuggest.close')}
        >
          ×
        </button>
        <div className="market-suggest-badge" aria-hidden="true">
          <CountryFlag region={getRegion(target.code)} className="market-suggest-flag" />
        </div>
        <h2 id="market-suggest-title" className="market-suggest-title">
          {t('marketSuggest.title', { country: countryName })}
        </h2>
        <p className="market-suggest-body">
          {t('marketSuggest.body', { country: countryName })}
        </p>
        {showLocalLine ? (
          <p className="market-suggest-note" lang={localLang}>
            {translate(localLang, 'marketSuggest.body', { country: localName })}
          </p>
        ) : null}
        <div className="market-suggest-actions">
          <button
            type="button"
            className="market-suggest-go"
            onClick={() => {
              setVisible(false);
              setRegion(target.code);
            }}
          >
            {t('marketSuggest.go', { country: countryName })}
          </button>
          <button type="button" className="market-suggest-stay" onClick={close}>
            {t('marketSuggest.stay')}
          </button>
        </div>
      </div>
    </div>
  );
}
