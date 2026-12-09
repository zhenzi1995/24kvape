'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { stripMarketPrefix } from '@/lib/market/market-path';
import {
  DEFAULT_NAV_MENU,
  type NavMenuItem,
} from '@/lib/storefront-ops';

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href) || href.startsWith('//');
}

function resolveNavItems(raw: NavMenuItem[] | undefined): NavMenuItem[] {
  const list = (raw?.length ? raw : DEFAULT_NAV_MENU).filter((item) => item.enabled);
  return list.length > 0 ? list : DEFAULT_NAV_MENU.filter((item) => item.enabled);
}

export function NavMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const innerPath = stripMarketPrefix(pathname ?? '/');
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const ops = useStorefrontOps();

  const items = useMemo(() => resolveNavItems(ops.navMenu), [ops.navMenu]);

  return (
    <nav className="nav-menu" aria-label={t('nav.menu')}>
      {items.map((item) => {
        const external = isExternalHref(item.href);
        const href = external ? item.href : lp(item.href);
        const active =
          !external &&
          (innerPath === item.href || innerPath.startsWith(`${item.href}/`));

        const custom = item.label.trim();
        let label = custom;
        if (!label && item.i18nKey) {
          const translated = t(item.i18nKey as 'nav.vapeStore');
          label =
            translated === item.i18nKey ? item.fallbackLabel : translated;
        }
        if (!label) label = item.fallbackLabel || item.href;

        if (external) {
          return (
            <a
              key={item.id}
              href={href}
              className={active ? 'is-active' : undefined}
              target={item.openInNewTab ? '_blank' : undefined}
              rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
            >
              <span>{label}</span>
            </a>
          );
        }

        return (
          <Link
            key={item.id}
            href={href}
            className={active ? 'is-active' : undefined}
            onMouseEnter={() => router.prefetch(href)}
            onFocus={() => router.prefetch(href)}
            {...(item.openInNewTab
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
          >
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
