'use client';

import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useContactSheetOptional } from '@/contexts/ContactSheetContext';
import { openChatwoot } from '@/lib/chatwoot';

/** PC 直接聊天；手机先弹出联系方式选择 */
export function ContactSupportButton({ label }: { label?: string }) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const sheet = useContactSheetOptional();

  return (
    <button
      type="button"
      className="policy-contact-btn contact-support-btn"
      onClick={() => {
        if (typeof window !== 'undefined' && window.matchMedia('(max-width: 960px)').matches) {
          sheet?.openSheet();
          return;
        }
        void openChatwoot(lp('/contact'));
      }}
      suppressHydrationWarning
    >
      {label ?? t('tips.contactUs')}
    </button>
  );
}
