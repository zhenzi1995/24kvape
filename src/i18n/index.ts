'use client';

import { useCallback } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import {
  translate,
  type TranslateParams,
} from '@/i18n/translate';

export function useTranslation() {
  const { languageCode, channelSlug } = useLocale();

  const t = useCallback(
    (key: string, params?: TranslateParams) =>
      translate(languageCode, key, params),
    [languageCode],
  );

  const siteLabel = t(`channel.${channelSlug}`);

  return { t, languageCode, siteLabel };
}

export { translate, translateNavLabel, translateCountryName, translateUi } from '@/i18n/translate';
export { resolveUiLanguage } from '@/i18n/resolve-ui-language';
