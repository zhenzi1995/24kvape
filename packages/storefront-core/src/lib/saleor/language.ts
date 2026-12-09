import type { LanguageCode } from '@/config/store.config';
import { SALEOR_LANGUAGE_MAP } from '@/config/markets.catalog';

/**
 * 市场 URL 段 / 偶发误传码 → 前台 language
 * 例：si（斯洛文尼亚渠道段）→ sl（语言），再映射 SL_SI
 */
const LANGUAGE_ALIASES: Record<string, LanguageCode> = {
  si: 'sl',
  sj: 'sl',
};

function normalizeLanguageKey(languageCode: string): string {
  const raw = languageCode.trim().toLowerCase().replace(/_/g, '-');
  const base = raw.split('-')[0] || raw;
  return LANGUAGE_ALIASES[base] ?? LANGUAGE_ALIASES[raw] ?? base;
}

/**
 * 前台 language → Saleor LanguageCodeEnum
 * 须与 Dashboard → Translations 下拉一致：
 * hr→HR_HR，sk→SK_SK，sl/si→SL_SI（勿用短码 HR/SK/SL，否则拉不到翻译）
 */
export function toSaleorLanguageCode(languageCode: string): string {
  const key = normalizeLanguageKey(languageCode);
  const hit = SALEOR_LANGUAGE_MAP[key as LanguageCode];
  return hit?.primary ?? key.toUpperCase().replace('-', '_');
}

/** 按优先级列出可尝试的 Saleor 语言码 */
export function saleorLanguageCodeCandidates(languageCode: string): string[] {
  const key = normalizeLanguageKey(languageCode);
  const hit = SALEOR_LANGUAGE_MAP[key as LanguageCode];
  const primary = toSaleorLanguageCode(languageCode);
  const extra = hit?.fallbacks ?? [];
  return [...new Set([primary, ...extra])];
}
