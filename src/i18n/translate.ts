import type { LanguageCode } from '@/config/store.config';
import { MESSAGES } from '@/i18n/messages';
import { HOME_MYSTERY_I18N } from '@/i18n/mystery-headline';
import { resolveUiLanguage } from '@/i18n/resolve-ui-language';
import type { UiLanguage } from '@/i18n/types';

export type TranslateParams = Record<string, string | number>;

/** HMR/缺字典时仍避免把 key 渲进 DOM（会和水合后的文案打架） */
const HARD_FALLBACKS: Record<string, string> = {
  'nav.store': 'Store',
  'nav.vapeStore': 'Vape Store',
  'nav.home': 'Home',
  'nav.cart': 'Cart',
  'nav.account': 'Account',
  'nav.support': 'Contact',
  'nav.supportPage': 'Support',
  'nav.tabbar': 'Main navigation',
  'locale.switchChannelHint':
    'Please choose the market that matches your delivery country.',
  'locale.internationalHint':
    'Store ships worldwide in USD. Choose your local market for local stock and shipping.',
  'locale.country': 'Country / region',
  'locale.current': 'Current',
};

function interpolate(text: string, params?: TranslateParams): string {
  if (!params) return text;
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    text,
  );
}

export function translate(
  languageCode: LanguageCode,
  key: string,
  params?: TranslateParams,
): string {
  const ui = resolveUiLanguage(languageCode);
  if (key === 'home.mysteryTitle') {
    return HOME_MYSTERY_I18N[languageCode]?.title ?? HOME_MYSTERY_I18N.en.title;
  }
  if (key === 'home.mysterySub') {
    return HOME_MYSTERY_I18N[languageCode]?.sub ?? HOME_MYSTERY_I18N.en.sub;
  }
  let text =
    MESSAGES[ui]?.[key] ??
    MESSAGES.en?.[key] ??
    MESSAGES.ja?.[key] ??
    HARD_FALLBACKS[key] ??
    key;
  // 缺翻译时避免把 key 直接露到 UI（也会触发水合不一致）
  if (text === key) {
    text =
      MESSAGES.en?.[key] ??
      HARD_FALLBACKS[key] ??
      key;
  }
  return interpolate(text, params);
}

export function translateUi(
  ui: UiLanguage,
  key: string,
  params?: TranslateParams,
): string {
  const text =
    MESSAGES[ui]?.[key] ?? MESSAGES.en?.[key] ?? key;
  return interpolate(text, params);
}

export function translateNavLabel(
  languageCode: LanguageCode,
  collectionSlug: string,
  fallback: string,
): string {
  const key = `nav.collections.${collectionSlug}`;
  const ui = resolveUiLanguage(languageCode);
  return MESSAGES[ui]?.[key] ?? MESSAGES.en?.[key] ?? fallback;
}

export function translateCountryName(
  languageCode: LanguageCode,
  country: { code: string; nameEn: string },
): string {
  const key = `country.${country.code}`;
  const ui = resolveUiLanguage(languageCode);
  return MESSAGES[ui]?.[key] ?? MESSAGES.en?.[key] ?? country.nameEn;
}
