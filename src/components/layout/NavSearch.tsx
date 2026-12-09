'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
    <span className="nav-search-tag-hot" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3.2c1.4 2.2.6 3.8-.2 5-.7 1-1.6 1.8-1.6 3.2a3.6 3.6 0 0 0 7.2 0c0-2.6-2.2-4.2-3.2-5.8-.5-.8-.8-1.6-.8-2.4 1.8 1 3.6 2.8 3.6 5.6A5.4 5.4 0 0 1 12 20.2 5.4 5.4 0 0 1 6.6 14.8c0-2.4 1.4-4 2.8-5.4.8-.8 1.6-1.8 1.6-3.2 0-1 .4-2 1-3Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

/** 顶栏搜索：搜索历史 + 热词（桌面下拉 / 手机全屏） */
export function NavSearch() {
  const { lp } = useLocalizedPath();
  const { t } = useTranslation();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const action = lp('/search');

  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<SearchRecentItem[]>([]);
  const [discover, setDiscover] = useState<SearchDiscoverItem[]>([]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')?.trim();
    if (q && inputRef.current) {
      inputRef.current.value = q;
    }
  }, []);

  // 热词只在首次打开搜索面板时才拉取（共享缓存，不再每个页面都请求）
  const openPanel = useCallback(() => {
    setRecent(readSearchRecent());
    setOpen(true);
    void loadStorefrontOps().then((ops) => setDiscover(ops.searchDiscover ?? []));
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const onMenu = () => setOpen(false);
    window.addEventListener('24kvape-close-search', onMenu);
    return () => window.removeEventListener('24kvape-close-search', onMenu);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        inputRef.current?.contains(target)
      ) {
        return;
      }
      // 手机全屏层：点空白不关，靠关闭按钮；桌面点外侧关闭
      if (window.matchMedia('(max-width: 960px)').matches) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('nav-locked');
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('nav-locked');
    };
  }, [open]);

  const resolveImage = (keyword: string, explicit?: string) => {
    if (explicit?.trim()) return explicit.trim();
    const hit = discover.find(
      (d) => d.keyword.toLowerCase() === keyword.trim().toLowerCase(),
    );
    return hit?.imageUrl?.trim() || undefined;
  };

  const goSearch = (q: string, imageUrl?: string) => {
    const term = q.trim();
    if (!term) return;
    pushSearchRecent(term, resolveImage(term, imageUrl));
    setOpen(false);
    if (inputRef.current) inputRef.current.value = term;
    router.push(`${action}?q=${encodeURIComponent(term)}`);
  };

  const clearRecent = () => {
    clearSearchRecent();
    setRecent([]);
  };

  const showPanel = open;

  return (
    <div className={`nav-search${open ? ' is-open' : ''}`}>
      <div className="nav-search-bar">
        {open ? (
          <button
            type="button"
            className="nav-search-close"
            onClick={closePanel}
            aria-label={t('nav.searchClose')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
              <path
                d="M15 6 9 12l6 6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : null}
        <form
          className="nav-search-form"
          role="search"
          action={action}
          method="get"
          suppressHydrationWarning
          onSubmit={(e) => {
            const q = inputRef.current?.value?.trim() ?? '';
            if (q) pushSearchRecent(q, resolveImage(q));
          }}
        >
          <input
            ref={inputRef}
            type="search"
            name="q"
            placeholder={t('nav.searchPlaceholder')}
            aria-label={t('nav.searchAria')}
            enterKeyHint="search"
            autoComplete="off"
            suppressHydrationWarning
            onFocus={openPanel}
            onClick={openPanel}
          />
          <button
            type="submit"
            className="search-btn"
            aria-label={t('nav.searchSubmit')}
            onClick={(e) => {
              // 手机：点搜索直接进 /search 页（页面内自带输入），不再展开顶栏浮层
              if (
                !open &&
                typeof window !== 'undefined' &&
                window.matchMedia('(max-width: 960px)').matches
              ) {
                e.preventDefault();
                router.push(action);
              }
            }}
          >
            <svg className="search-ico search-ico--fill" viewBox="0 0 1024 1024" aria-hidden="true">
              <path d="M486.4 102.4c212.1 0 384 171.9 384 384 0 78.4-23.5 151.3-63.8 212l147.5 132.4c21 18.9 22.8 51.3 3.9 72.3-17.4 19.4-46.4 22.4-67.2 7.9l-5.1-4-146.5-131.5c-67.5 59.1-156 94.9-252.8 94.9-212.1 0-384-171.9-384-384 0-212.1 171.9-384 384-384z" />
            </svg>
            <svg className="search-ico search-ico--line" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M15.8 15.8 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </form>
      </div>

      {showPanel ? (
        <div className="nav-search-panel" ref={panelRef} role="listbox">
          <div className="nav-search-section">
            <div className="nav-search-section-head">
              <span>{t('nav.searchRecent')}</span>
              {recent.length > 0 ? (
                <button
                  type="button"
                  className="nav-search-clear"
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
              <div className="nav-search-tags">
                {recent.map((item) => {
                  const img = resolveImage(item.keyword, item.imageUrl);
                  return (
                    <button
                      key={`r-${item.keyword}`}
                      type="button"
                      className="nav-search-tag"
                      onClick={() => goSearch(item.keyword, img)}
                    >
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" className="nav-search-tag-img" />
                      ) : (
                        <SearchGlyph className="nav-search-tag-ico" />
                      )}
                      <span>{item.keyword}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="nav-search-empty">{t('nav.searchRecentEmpty')}</p>
            )}
          </div>

          {discover.length > 0 ? (
            <div className="nav-search-section">
              <div className="nav-search-section-head">
                <span>{t('nav.searchDiscover')}</span>
              </div>
              <div className="nav-search-tags">
                {discover.map((item) => (
                  <button
                    key={`d-${item.keyword}`}
                    type="button"
                    className="nav-search-tag"
                    onClick={() => goSearch(item.keyword, item.imageUrl)}
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="nav-search-tag-img"
                      />
                    ) : item.hot ? (
                      <HotGlyph />
                    ) : (
                      <SearchGlyph className="nav-search-tag-ico" />
                    )}
                    <span>{item.keyword}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
