'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { pushSearchRecent } from '@/lib/catalog/search-recent';

interface SearchPageShellProps {
  initialQuery?: string;
  children: React.ReactNode;
}

export function SearchPageShell({ initialQuery = '', children }: SearchPageShellProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lp } = useLocalizedPath();
  const { t } = useTranslation();
  const urlQuery = searchParams.get('q')?.trim() ?? '';
  const [query, setQuery] = useState(initialQuery || urlQuery);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setQuery(urlQuery || initialQuery);
  }, [urlQuery, initialQuery]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    document.body.classList.add('search-mobile-page');
    return () => document.body.classList.remove('search-mobile-page');
  }, [isMobile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = query.trim();
    if (!term) return;
    pushSearchRecent(term);
    router.push(`${lp('/search')}?q=${encodeURIComponent(term)}`);
  };

  if (!isMobile) {
    return <>{children}</>;
  }

  return (
    <div className="search-mobile-wrap">
      <header className="search-mobile-header">
        <button
          type="button"
          className="search-mobile-back"
          aria-label={t('search.back')}
          onClick={() => router.back()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
          </svg>
        </button>
        <form className="search-mobile-form" role="search" onSubmit={handleSubmit}>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('nav.searchPlaceholder')}
            aria-label={t('nav.searchAria')}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            autoFocus={!query}
          />
          <button type="submit" className="search-mobile-submit" aria-label={t('nav.searchSubmit')}>
            <svg viewBox="0 0 1024 1024" aria-hidden="true">
              <path d="M486.4 102.4c212.1 0 384 171.9 384 384 0 78.4-23.5 151.3-63.8 212l147.5 132.4c21 18.9 22.8 51.3 3.9 72.3-17.4 19.4-46.4 22.4-67.2 7.9l-5.1-4-146.5-131.5c-67.5 59.1-156 94.9-252.8 94.9-212.1 0-384-171.9-384-384 0-212.1 171.9-384 384-384z" />
            </svg>
          </button>
        </form>
      </header>
      <div className="search-mobile-body">{children}</div>
    </div>
  );
}
