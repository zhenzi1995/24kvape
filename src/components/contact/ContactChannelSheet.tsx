'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  contactLabel,
  dockContactMethods,
  resolveContactMethods,
} from '@/lib/contact-methods';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { useContactSheet } from '@/contexts/ContactSheetContext';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { openChatwoot } from '@/lib/chatwoot';
import { preloadChatwoot } from '@/lib/chatwoot-loader';
import { ContactChannelIcon } from '@/components/ui/ContactIcons';
import '@/styles/contact-sheet.css';

/** 手机端联系方式底部选择层：Chat / Telegram / X / Facebook */
export function ContactChannelSheet() {
  const { open, closeSheet } = useContactSheet();
  const { t } = useTranslation();
  const ops = useStorefrontOps();
  const channels = dockContactMethods(resolveContactMethods(ops.contacts));
  const { lp } = useLocalizedPath();
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('nav-locked');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('nav-locked');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, closeSheet]);

  // open 只会在客户端交互后变 true，SSR 恒为 null，无需 mounted 二次渲染
  if (!open) return null;

  return createPortal(
    <div className="contact-sheet-root" role="presentation">
      <button
        type="button"
        className="contact-sheet-scrim"
        aria-label={t('nav.close')}
        onClick={closeSheet}
      />
      <div
        className="contact-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t('support.pickChannel')}
      >
        <div className="contact-sheet-handle" aria-hidden="true" />
        <p className="contact-sheet-title">{t('support.pickChannel')}</p>
        <div className="contact-sheet-list">
          {channels.map((ch) =>
            ch.kind === 'chat' ? (
              <button
                key={ch.id}
                type="button"
                className={`contact-sheet-item contact-sheet-item--${ch.id}`}
                onPointerEnter={preloadChatwoot}
                onFocus={preloadChatwoot}
                onClick={() => {
                  closeSheet();
                  void openChatwoot(lp('/contact'));
                }}
              >
                <span className="contact-sheet-ico">
                  <ContactChannelIcon icon={ch.icon} iconUrl={ch.iconUrl} />
                </span>
                <span>{contactLabel(ch, t)}</span>
              </button>
            ) : (
              <a
                key={ch.id}
                className={`contact-sheet-item contact-sheet-item--${ch.icon}`}
                href={ch.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeSheet}
              >
                <span className="contact-sheet-ico">
                  <ContactChannelIcon icon={ch.icon} iconUrl={ch.iconUrl} />
                </span>
                <span>{contactLabel(ch, t)}</span>
              </a>
            ),
          )}
        </div>
        <button
          type="button"
          className="contact-sheet-cancel"
          onClick={closeSheet}
        >
          {t('nav.close')}
        </button>
      </div>
    </div>,
    document.body,
  );
}
