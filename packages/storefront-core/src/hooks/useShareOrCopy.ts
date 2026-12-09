'use client';

import { useCallback } from 'react';
import { copyTextToClipboard } from '@/lib/runtime/copy-to-clipboard';
import { useTranslation } from '@/i18n';
import { useTimedToast } from '@/hooks/useTimedToast';

/** 优先系统分享，失败则复制链接并 toast 提示 */
export function useShareOrCopy() {
  const { t } = useTranslation();
  const toast = useTimedToast();

  const share = useCallback(
    async (payload: { title: string; url?: string; text?: string }) => {
      if (typeof window === 'undefined') return;

      const url = payload.url ?? window.location.href;
      const shareData = { title: payload.title, text: payload.text ?? payload.title, url };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }

      const copied = await copyTextToClipboard(url);
      toast.show(copied ? t('productDetail.shareCopied') : t('productDetail.shareFailed'));
    },
    [t, toast],
  );

  return { share, toastMessage: toast.message };
}
