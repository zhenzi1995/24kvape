/**
 * 地区 / 语言运行时工具（配置见 src/config/store.config.ts）
 */
import {
  DEFAULT_LANGUAGE_CODE,
  STORE_COUNTRIES,
  getChannel,
  getChannelForCountry,
  getCountryOrDefault,
  getLanguage,
  getLanguagesForChannel,
  getLanguagesForChannelAndCountry,
  resolveLanguageForChannel,
  resolveLanguageForChannelAndCountry,
  resolveLanguageForCountry,
  type ChannelConfig,
  type ChannelSlug,
  type CountryConfig,
  type LanguageCode,
  type LanguageConfig,
} from '@/config/store.config';

export type {
  ChannelSlug,
  ChannelConfig,
  CountryConfig,
  LanguageCode,
  LanguageConfig,
};

/** 兼容旧组件：国家 + 渠道站点名 */
export interface RegionOption extends CountryConfig {
  siteLabel: string;
}

export type LanguageOption = LanguageConfig;

export const REGIONS: RegionOption[] = STORE_COUNTRIES.map((country) => ({
  ...country,
  siteLabel: getChannel(country.channelSlug).siteLabel,
}));

export {
  DEFAULT_LANGUAGE_CODE,
  getChannel,
  getChannelForCountry,
  getLanguagesForChannel,
  getLanguagesForChannelAndCountry,
  resolveLanguageForChannel,
  resolveLanguageForChannelAndCountry,
  resolveLanguageForCountry,
};

export function getRegion(code: string): RegionOption {
  const country = getCountryOrDefault(code);
  return {
    ...country,
    siteLabel: getChannel(country.channelSlug).siteLabel,
  };
}

/** 国家列表按 渠道 → 货币 分组（设置页用） */
export interface RegionCurrencyGroup {
  currency: string;
  currencySymbol: string;
  regions: RegionOption[];
}

export interface RegionChannelGroup {
  channelSlug: ChannelSlug;
  channelLabel: string;
  currencies: RegionCurrencyGroup[];
}

export { getLanguage };

export function formatCurrency(
  amount: number,
  currency: string,
  language: LanguageCode,
) {
  try {
    return new Intl.NumberFormat(language, {
      style: 'currency',
      currency,
      minimumFractionDigits:
        currency === 'JPY' || currency === 'KRW' || currency === 'HUF' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
