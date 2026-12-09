'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  contactLabel,
  dockContactMethods,
  resolveContactMethods,
} from '@/lib/contact-methods';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { openChatwoot } from '@/lib/chatwoot';
import { preloadChatwoot } from '@/lib/chatwoot-loader';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { ContactChannelIcon } from '@/components/ui/ContactIcons';
import '@/styles/side-dock.css';

function TopIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12l1.41 1.41L11 7.83V20h2V7.83l5.59 5.58L20 12l-8-8-8 8z" />
    </svg>
  );
}

function pathHasInlineCartRail(pathname: string | null): boolean {
  const inner = stripMarketPrefix(pathname ?? '/');
  return inner === '/shop' || inner.startsWith('/products/');
}

export function FixedSideDock() {
  const { t } = useTranslation();
  const ops = useStorefrontOps();
  const channels = dockContactMethods(resolveContactMethods(ops.contacts));
  const { lp } = useLocalizedPath();
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);
  const railPage = useMemo(() => pathHasInlineCartRail(pathname), [pathname]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 320);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <aside
      className={`side-dock${railPage ? ' side-dock--rail-page' : ''}`}
      aria-label={t('float.quickNav')}
    >
      <div className="side-dock-panel">
        {channels.map((ch) =>
          ch.kind === 'chat' ? (
            <button
              key={ch.id}
              type="button"
              className="side-dock-item"
              data-id={ch.icon}
              aria-label={contactLabel(ch, t)}
              onPointerEnter={preloadChatwoot}
              onFocus={preloadChatwoot}
              onClick={() => openChatwoot(lp('/contact'))}
            >
              <span className="side-dock-icon">
                <ContactChannelIcon icon={ch.icon} iconUrl={ch.iconUrl} />
              </span>
            </button>
          ) : (
            <a
              key={ch.id}
              className="side-dock-item"
              data-id={ch.icon}
              href={ch.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={contactLabel(ch, t)}
            >
              <span className="side-dock-icon">
                <ContactChannelIcon icon={ch.icon} iconUrl={ch.iconUrl} />
              </span>
            </a>
          ),
        )}
      </div>

      {showTop && (
        <button
          type="button"
          className="side-dock-item side-dock-top"
          data-id="top"
          aria-label={t('float.backToTop')}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <span className="side-dock-icon">
            <TopIcon />
          </span>
        </button>
      )}
    </aside>
  );
}
