import type { LanguageCode } from '@/config/store.config';
import type { UiLanguage } from '@/i18n/types';

export function resolveUiLanguage(code: LanguageCode): UiLanguage {
  return code;
}
