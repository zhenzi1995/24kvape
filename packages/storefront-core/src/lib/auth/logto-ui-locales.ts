/**
 * 店面语言码 → Logto ui_locales（OIDC）
 */
import type { LanguageCode } from '@/config/store.config';
import { LOGTO_UI_LOCALE_MAP } from '@/config/markets.catalog';

export function toLogtoUiLocales(languageCode: LanguageCode): string {
  return LOGTO_UI_LOCALE_MAP[languageCode] ?? 'en';
}

/** 发起 Logto 登录时附带当前 UI 语言 */
export function logtoSignInExtraParams(
  languageCode: LanguageCode,
): Record<string, string> {
  return { ui_locales: toLogtoUiLocales(languageCode) };
}
