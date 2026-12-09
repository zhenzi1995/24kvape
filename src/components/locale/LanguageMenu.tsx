'use client';

import { useMemo, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useLocale } from '@/contexts/LocaleContext';
import {
  getChannel,
  getLocalMarketCountries,
  STORE_LANGUAGES,
  type LanguageCode,
} from '@/config/store.config';
import { getRegion, REGIONS, type RegionOption } from '@/lib/locale';
import { CountryFlag } from '@/components/locale/CountryFlag';
import { RegionSwitchConfirm } from '@/components/locale/RegionSwitchConfirm';
import { useTranslation } from '@/i18n';
import '@/styles/locale-modal.css';

function languageUiLabel(code: LanguageCode): string {
  return STORE_LANGUAGES[code]?.label ?? code;
}

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3.2a15.4 15.4 0 0 0-1.3-3.3A8.03 8.03 0 0 1 18.9 8zM12 4c.7 0 2.1 1.7 2.8 4H9.2C9.9 5.7 11.3 4 12 4zM4.3 14a8.1 8.1 0 0 1 0-4h3.5a17 17 0 0 0 0 4H4.3zm.8 2h3.2c.3 1.2.7 2.3 1.3 3.3A8.03 8.03 0 0 1 5.1 16zM8.1 8H4.9a8.03 8.03 0 0 1 3.2-3.3A15.4 15.4 0 0 0 8.1 8zM12 20c-.7 0-2.1-1.7-2.8-4h5.6c-.7 2.3-2.1 4-2.8 4zm3.1-6H8.9a15.2 15.2 0 0 1 0-4h6.2a15.2 15.2 0 0 1 0 4zm.5 5.3c.6-1 1-2.1 1.3-3.3h3.2a8.03 8.03 0 0 1-4.5 3.3zM16.2 14h3.5a8.1 8.1 0 0 0 0-4h-3.5a17 17 0 0 1 0 4z"
      />
    </svg>
  );
}

/** 国名：本国语固定写法，不随 UI 语言翻译（如 日本 / Polska / Deutschland） */
function nativeCountryLabel(item: RegionOption): string {
  if (item.code === 'GLOBAL') return 'Worldwide';
  return item.nameNative || item.nameEn || item.name;
}

/** 单行：国名 - 货币符号（不再单独货币区） */
function regionLineLabel(item: RegionOption): string {
  return `${nativeCountryLabel(item)} - ${item.currencySymbol}`;
}

export function LanguageMenu({ embedded = false }: { embedded?: boolean }) {
  const {
    region,
    regionCode,
    channelSlug,
    languageCode,
    availableLanguages,
    setLanguage,
    setRegion,
  } = useLocale();
  const { items } = useCart();
  const { t } = useTranslation();
  const [pendingRegion, setPendingRegion] = useState<RegionOption | null>(null);

  /** 仅国际站 + 插件已开启的本地市场（与运营「本地市场」勾选一致） */
  const regionList = useMemo(() => {
    const international = REGIONS.filter((r) => r.code === 'GLOBAL');
    const others = getLocalMarketCountries()
      .map((c) => getRegion(c.code))
      .sort((a, b) =>
        nativeCountryLabel(a).localeCompare(nativeCountryLabel(b), 'en'),
      );
    return [...international, ...others];
  }, []);

  const triggerLabel = regionLineLabel(region);

  const pendingChannel = pendingRegion
    ? getChannel(pendingRegion.channelSlug)
    : null;
  const channelWillChange =
    pendingRegion != null && pendingRegion.channelSlug !== channelSlug;

  const handleSelectRegion = (item: RegionOption) => {
    if (item.code === regionCode) return;
    setPendingRegion(item);
  };

  const confirmSwitch = () => {
    if (!pendingRegion) return;
    // 不清车：错渠道行会在购物车置灰，可回原站继续结或删掉重加
    setRegion(pendingRegion.code);
    setPendingRegion(null);
  };

  const panel = (
          <div className={embedded ? 'dropdown-card lang-embedded-card' : 'dropdown-card'}>
            <div className="lang-scroll">
              <div className="lang-title">{t('lang.title')}</div>
              <div className="lang-lang-list">
                {availableLanguages.map((lang) => (
                  <label
                    className="lang-item"
                    key={lang.code}
                    onClick={() => setLanguage(lang.code as LanguageCode)}
                  >
                    <input
                      type="radio"
                      name={embedded ? 'lang-embedded' : 'lang'}
                      checked={languageCode === lang.code}
                      readOnly
                    />
                    <span>
                      {languageUiLabel(lang.code as LanguageCode) || lang.label}
                    </span>
                  </label>
                ))}
              </div>

              <div className="dropdown-divider lang-region-divider" />
              <div className="lang-title">{t('locale.country')}</div>
              <p className="lang-switch-hint">{t('locale.switchChannelHint')}</p>

              <div className="lang-region-list">
                {regionList.map((item) => {
                  const isGlobal = item.code === 'GLOBAL';
                  const isCurrent = regionCode === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      className={`lang-region-item${isCurrent ? ' is-current' : ''}`}
                      onClick={() => handleSelectRegion(item)}
                    >
                      {isGlobal ? (
                        <GlobeIcon className="flag flag--globe" />
                      ) : (
                        <CountryFlag region={item} className="flag" />
                      )}
                      <span className="lang-region-name">
                        {regionLineLabel(item)}
                      </span>
                      {isCurrent ? (
                        <span className="lang-region-current">
                          {t('locale.current')}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {regionCode === 'GLOBAL' ? (
              <p className="lang-market-hint">
                {t('locale.internationalHint')}
              </p>
            ) : (
              <p className="lang-market-hint lang-market-hint--local">
                {t('locale.switchChannelHint')}
              </p>
            )}
          </div>
  );

  if (embedded) {
    return (
      <>
        <div className="lang-embedded">{panel}</div>
        <RegionSwitchConfirm
          region={pendingRegion}
          channel={pendingChannel}
          channelWillChange={channelWillChange}
          hasCartItems={items.length > 0}
          onConfirm={confirmSwitch}
          onCancel={() => setPendingRegion(null)}
        />
      </>
    );
  }

  return (
    <>
      <div className="action-lang-wrap">
        <button
          type="button"
          className="action action-icon action-lang"
          aria-label={`${triggerLabel} ${languageUiLabel(languageCode)}`}
          aria-haspopup="listbox"
        >
          {regionCode === 'GLOBAL' ? (
            <GlobeIcon className="flag flag--globe" />
          ) : (
            <CountryFlag region={region} className="flag" />
          )}
          <span className="action-lang-label">{triggerLabel}</span>
          <svg
            className="action-lang-caret"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M6.7 9.3a1 1 0 0 1 1.4 0L12 13.2l3.9-3.9a1 1 0 1 1 1.4 1.4l-4.6 4.6a1 1 0 0 1-1.4 0L6.7 10.7a1 1 0 0 1 0-1.4z" />
          </svg>
        </button>

        <div className="lang-dropdown">{panel}</div>
      </div>

      <RegionSwitchConfirm
        region={pendingRegion}
        channel={pendingChannel}
        channelWillChange={channelWillChange}
        hasCartItems={items.length > 0}
        onConfirm={confirmSwitch}
        onCancel={() => setPendingRegion(null)}
      />
    </>
  );
}
