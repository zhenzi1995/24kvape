import {
  getCountryOrDefault,
  resolveLanguageForChannelAndCountry,
  type LanguageCode,
} from '@/config/store.config';
import { LOCALE_COOKIE } from '@/lib/market/locale-cookies';
import { brandKey } from '@/config/brand';

/** 仅缓存语言；渠道只走 URL，不再本地持久化 */
export const LOCALE_STORAGE_KEY = brandKey('locale');

export interface PersistedLocale {
  regionCode: string;
  languageCode: LanguageCode;
}

function expireCookie(name: string) {
  document.cookie = `${name}=;path=/;max-age=0;SameSite=Lax`;
}

export function persistLanguageChange(
  regionCode: string,
  languageCode: LanguageCode,
): PersistedLocale {
  return persistLocale(regionCode, languageCode);
}

/** 切换国家：更新 region，并将语言设为该国家默认语言（渠道由随后的 URL 跳转决定） */
export function persistRegionChange(regionCode: string): PersistedLocale {
  const country = getCountryOrDefault(regionCode);
  return persistLocale(country.code, country.defaultLanguage);
}

export function persistLocale(
  regionCode: string,
  currentLanguage?: LanguageCode,
): PersistedLocale {
  const country = getCountryOrDefault(regionCode);
  const languageCode = currentLanguage
    ? resolveLanguageForChannelAndCountry(
        country.channelSlug,
        country.code,
        currentLanguage,
      )
    : country.defaultLanguage;
  const state: PersistedLocale = {
    regionCode: country.code,
    languageCode,
  };

  if (typeof window === 'undefined') return state;

  // 只持久化语言；清除旧版渠道 cookie / localStorage 中的地区驱动
  localStorage.setItem(
    LOCALE_STORAGE_KEY,
    JSON.stringify({ languageCode: state.languageCode }),
  );

  const maxAge = 60 * 60 * 24 * 365;
  const opts = `path=/;max-age=${maxAge};SameSite=Lax`;
  expireCookie(LOCALE_COOKIE.channel);
  expireCookie(LOCALE_COOKIE.country);
  document.cookie = `${LOCALE_COOKIE.lang}=${state.languageCode};${opts}`;
  document.documentElement.lang = state.languageCode;

  return state;
}

/** 仅读取已缓存的语言偏好（忽略旧版 regionCode，避免用本地地区改写渠道 URL） */
export function readPersistedLanguage(): LanguageCode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedLocale>;
    if (typeof parsed.languageCode === 'string' && parsed.languageCode) {
      return parsed.languageCode as LanguageCode;
    }
    return null;
  } catch {
    return null;
  }
}
