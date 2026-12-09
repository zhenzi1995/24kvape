'use client';

import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LanguageMenu } from '@/components/locale/LanguageMenu';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';

function DrawerLinkIcon({ name }: { name: 'support' | 'about' | 'terms' | 'privacy' | 'shipping' | 'stores' | 'wholesale' }) {
  const common = {
    viewBox: '0 0 24 24',
    width: 20,
    height: 20,
    'aria-hidden': true as const,
  };
  switch (name) {
    case 'support':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2a8 8 0 0 0-8 8v2.5A2.5 2.5 0 0 0 6.5 15H8v-5a4 4 0 1 1 8 0v5h1.5A2.5 2.5 0 0 0 20 12.5V10a8 8 0 0 0-8-8zm-2 17a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2h-4z"
          />
        </svg>
      );
    case 'stores':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M4 10v9h16v-9h-2V7l-2-3H8L6 7v3H4zm4-3 1-1.5h6L16 7v3H8V7zm-2 5h12v5H6v-5z"
          />
        </svg>
      );
    case 'wholesale':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M3 7h18v3H3V7zm1 4h16v9H4v-9zm4 3v3h6v-3H8z"
          />
        </svg>
      );
    case 'about':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 .01 20.01A10 10 0 0 0 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
          />
        </svg>
      );
    case 'terms':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM8 12h8v2H8v-2zm0 4h8v2H8v-2z"
          />
        </svg>
      );
    case 'privacy':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2 4 5v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V5l-8-3zm0 4a3 3 0 0 1 3 3v1h1v6H8v-6h1V9a3 3 0 0 1 3-3zm0 2a1 1 0 0 0-1 1v1h2V9a1 1 0 0 0-1-1z"
          />
        </svg>
      );
    case 'shipping':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M3 6h11v9H3V6zm11 2h4l3 3v4h-2.2a2.5 2.5 0 0 1-4.6 0H9.8a2.5 2.5 0 0 1-4.6 0H3v-2h2.18a2.5 2.5 0 0 1 4.64 0H14V8zm-7.5 8.5A1.5 1.5 0 1 0 7.5 19a1.5 1.5 0 0 0-1-2.5zm9 0A1.5 1.5 0 1 0 18.5 19a1.5 1.5 0 0 0-1-2.5z"
          />
        </svg>
      );
    default:
      return null;
  }
}

function DrawerLink({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: 'support' | 'about' | 'terms' | 'privacy' | 'shipping' | 'stores' | 'wholesale';
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Link href={href} onClick={onClick} className="nav-drawer-link">
      <span className="nav-drawer-link-icon">
        <DrawerLinkIcon name={icon} />
      </span>
      <span className="nav-drawer-link-text">{children}</span>
    </Link>
  );
}

export function MobileNavDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('nav-drawer-open');
    document.body.classList.add('nav-drawer-open');
    document.body.classList.add('nav-locked');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      html.classList.remove('nav-drawer-open');
      document.body.classList.remove('nav-drawer-open');
      document.body.classList.remove('nav-locked');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // open 只会在客户端交互后变 true，SSR 恒为 null，无需 mounted 二次渲染
  if (!open) return null;

  return createPortal(
    <div className="nav-drawer-root" role="presentation">
      <button
        type="button"
        className="nav-drawer-scrim"
        aria-label={t('nav.close')}
        onClick={onClose}
      />
      <aside
        className="nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.menu')}
      >
        <div className="nav-drawer-head">
          <span>{t('nav.menu')}</span>
          <button
            type="button"
            className="nav-drawer-close"
            onClick={onClose}
            aria-label={t('nav.close')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6.3 6.3a1 1 0 0 1 1.4 0L12 10.6l4.3-4.3a1 1 0 1 1 1.4 1.4L13.4 12l4.3 4.3a1 1 0 1 1-1.4 1.4L12 13.4l-4.3 4.3a1 1 0 1 1-1.4-1.4L10.6 12 6.3 7.7a1 1 0 0 1 0-1.4z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
        <nav className="nav-drawer-links">
          <DrawerLink href={lp('/stores')} icon="stores" onClick={onClose}>
            {t('nav.stores')}
          </DrawerLink>
          <DrawerLink href={lp('/wholesale')} icon="wholesale" onClick={onClose}>
            {t('nav.wholesale')}
          </DrawerLink>
          <DrawerLink href={lp('/support')} icon="support" onClick={onClose}>
            {t('nav.supportPage')}
          </DrawerLink>
          <DrawerLink href={lp('/about')} icon="about" onClick={onClose}>
            {t('nav.aboutUs')}
          </DrawerLink>
          <DrawerLink href={lp('/policies/terms')} icon="terms" onClick={onClose}>
            {t('footer.terms')}
          </DrawerLink>
          <DrawerLink href={lp('/policies/privacy')} icon="privacy" onClick={onClose}>
            {t('footer.privacy')}
          </DrawerLink>
          <DrawerLink href={lp('/policies/shipping')} icon="shipping" onClick={onClose}>
            {t('footer.link.shipping')}
          </DrawerLink>
        </nav>
        <div className="nav-drawer-locale">
          <p className="nav-drawer-locale-title">{t('nav.localeSettings')}</p>
          <LanguageMenu embedded />
        </div>
      </aside>
    </div>,
    document.body,
  );
}
