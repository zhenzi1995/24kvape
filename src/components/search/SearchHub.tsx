'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { loadStorefrontOps } from '@/hooks/useStorefrontOps';
import type { SearchDiscoverItem } from '@/lib/storefront-ops';
import {
  clearSearchRecent,
  pushSearchRecent,
  readSearchRecent,
  type SearchRecentItem,
} from '@/lib/catalog/search-recent';

function SearchGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm8.3 13.2 2 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HotGlyph() {
  return (
    <span className="search-hub-tag-hot" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3.2c1.4 2.2.6 3.8-.2 5-.7 1-1.6 1.8-1.6 3.2a3.6 3.6 0 0 0 7.2 0c0-2.6-2.2-4.2-3.2-5.8-.5-.8-.8-1.6-.8-2.4 1.8 1 3.6 2.8 3.6 5.6A5.4 5.4 0 0 1 12 20.2 5.4 5.4 0 0 1 6.6 14.8c0-2.4 1.4-4 2.8-5.4.8-.8 1.6-1.8 1.6-3.2 0-1 .4-2 1-3Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

/** 无关键词：搜索历史 + 后台热词；不展示推荐商品 */
export function SearchHub() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const router = useRouter();
  const [recent, setRecent] = useState<SearchRecentItem[]>([]);
  const [discover, setDiscover] = useState<SearchDiscoverItem[]>([]);

  useEffect(() => {
    setRecent(readSearchRecent());
    void loadStorefrontOps().then((ops) => setDiscover(ops.searchDiscover ?? []));
  }, []);

  const goSearch = (q: string, imageUrl?: string) => {
    const term = q.trim();
    if (!term) return;
    pushSearchRecent(term, imageUrl);
    router.push(`${lp('/search')}?q=${encodeURIComponent(term)}`);
  };

  const clearRecent = () => {
    clearSearchRecent();
    setRecent([]);
  };

  return (
    <section className="search-hub">
      <div className="search-hub-panel">
        <div className="search-hub-section">
          <div className="search-hub-section-head">
            <span>{t('nav.searchRecent')}</span>
            {recent.length > 0 ? (
              <button
                type="button"
                className="search-hub-clear"
                onClick={clearRecent}
                aria-label={t('nav.searchClearRecent')}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
                  <path
                    d="M9 3h6m-8 4h10m-1.5 0-.7 12.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6.5 7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>
          {recent.length > 0 ? (
            <div className="search-hub-tags">
              {recent.map((item) => (
                <button
                  key={`r-${item.keyword}`}
                  type="button"
                  className="search-hub-tag"
                  onClick={() => goSearch(item.keyword, item.imageUrl)}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" className="search-hub-tag-img" />
                  ) : (
                    <SearchGlyph className="search-hub-tag-ico" />
                  )}
                  <span>{item.keyword}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="search-hub-empty">{t('nav.searchRecentEmpty')}</p>
          )}
        </div>

        {discover.length > 0 ? (
          <div className="search-hub-section">
            <div className="search-hub-section-head">
              <span>{t('nav.searchDiscover')}</span>
            </div>
            <div className="search-hub-tags">
              {discover.map((item) => (
                <button
                  key={`d-${item.keyword}`}
                  type="button"
                  className="search-hub-tag"
                  onClick={() => goSearch(item.keyword, item.imageUrl)}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" className="search-hub-tag-img" />
                  ) : item.hot ? (
                    <HotGlyph />
                  ) : (
                    <SearchGlyph className="search-hub-tag-ico" />
                  )}
                  <span>{item.keyword}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
