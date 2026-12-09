'use client';

import { useEffect, useRef, useState } from 'react';
import {
  fetchContentPreview,
  isContentEngineEnabled,
  type ContentEntry,
  type ContentPage,
  type ContentSlot,
} from '@/lib/content/client';
import {
  loadContentSections,
  refetchSectionsWithAuth,
} from '@/lib/content/engine';
import { useContentAccessToken } from '@/hooks/useContentAccessToken';
import { useLocale } from '@/contexts/LocaleContext';
import type { ContentSectionData as RenderedSection } from '@/lib/content/client';

function pick(data: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return fallback;
}

function safeHref(value: unknown): string | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return null;
  if (raw.startsWith('/')) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? raw : null;
  } catch {
    return null;
  }
}

function fieldLabel(page: ContentPage, key: string): string {
  return page.fields.find((field) => field.key === key)?.label || key;
}

function renderValue(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.filter(Boolean).join('、');
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function renderFaq(section: RenderedSection) {
  return (
    <div className="pdp-faq-list">
      {section.page.entries.map((entry: ContentEntry) => {
        const question = pick(entry.data, ['question', 'title', 'name', 'label']);
        const answer = pick(entry.data, ['answer', 'content', 'body', 'text', 'description']);
        if (!question && !answer) return null;
        return (
          <details className="pdp-faq-item" key={entry.id}>
            <summary>{question || fieldLabel(section.page, 'question')}</summary>
            <div className="pdp-faq-answer">{answer}</div>
          </details>
        );
      })}
    </div>
  );
}

function renderSpecs(section: RenderedSection) {
  const rows: Array<{ key: string; label: string; value: string }> = [];
  for (const entry of section.page.entries) {
    const directKey = pick(entry.data, ['key', 'name', 'label']);
    const directValue = pick(entry.data, ['value', 'content', 'text']);
    if (directKey && directValue) {
      rows.push({ key: entry.id, label: directKey, value: directValue });
      continue;
    }
    for (const field of section.page.fields) {
      if (field.read === false || field.type === 'media' || field.type === 'media_list') continue;
      const value = renderValue(entry.data[field.key]);
      if (value) rows.push({ key: `${entry.id}:${field.key}`, label: field.label, value });
    }
  }
  if (!rows.length) return null;
  return (
    <div className="pdp-specs-table pdp-content-specs">
      {rows.map((row) => (
        <div className="pdp-spec-row" key={row.key}>
          <span className="pdp-spec-key">{row.label}</span>
          <span className="pdp-spec-val">{row.value}</span>
        </div>
      ))}
    </div>
  );
}

function renderDocs(section: RenderedSection) {
  return (
    <ul className="pdp-doc-list">
      {section.page.entries.map((entry) => {
        const title = pick(entry.data, ['title', 'name', 'label'], '文档');
        const href = safeHref(pick(entry.data, ['url', 'link', 'file', 'href']));
        const body = pick(entry.data, ['content', 'description', 'text']);
        return (
          <li key={entry.id}>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {title}
              </a>
            ) : (
              <strong>{title}</strong>
            )}
            {body ? <p>{body}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

function renderList(section: RenderedSection, ordered = false) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={ordered ? 'pdp-tutorial-list' : 'pdp-regulation-list'}>
      {section.page.entries.map((entry) => {
        const title = pick(entry.data, ['title', 'name', 'heading', 'question', 'label']);
        const body = pick(entry.data, ['content', 'body', 'text', 'answer', 'description']);
        return (
          <li key={entry.id}>
            {title ? <strong>{title}</strong> : null}
            {body ? <p>{body}</p> : null}
          </li>
        );
      })}
    </Tag>
  );
}

function renderRichText(section: RenderedSection) {
  return (
    <div className="pdp-content-text">
      {section.page.entries.map((entry) => {
        const text =
          pick(entry.data, ['content', 'body', 'text', 'description', 'answer']) ||
          pick(entry.data, ['title', 'name', 'heading']);
        return text ? <p key={entry.id}>{text}</p> : null;
      })}
    </div>
  );
}

function renderGeneric(section: RenderedSection) {
  return (
    <div className="pdp-content-generic">
      {section.page.entries.map((entry) => (
        <div className="pdp-content-generic-item" key={entry.id}>
          {section.page.fields.map((field) => {
            if (field.read === false || field.type === 'media' || field.type === 'media_list') {
              return null;
            }
            const value = renderValue(entry.data[field.key]);
            if (!value) return null;
            return (
              <div className="pdp-content-generic-row" key={field.key}>
                <span>{field.label}</span>
                <p>{value}</p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function renderBody(section: RenderedSection) {
  const renderer = String(section.slot.renderer || section.page.type.renderer || '');
  if (renderer === 'faq_list') return renderFaq(section);
  if (renderer === 'spec_table') return renderSpecs(section);
  if (renderer === 'doc_list') return renderDocs(section);
  if (renderer === 'tutorial_list') return renderList(section, true);
  if (renderer === 'regulation_list') return renderList(section, false);
  if (renderer === 'rich_text') return renderRichText(section);
  return renderGeneric(section);
}

export interface ContentSectionsProps {
  scope?: 'product' | 'category' | 'global';
  productSku?: string | null;
  target?: string | null;
  previewToken?: string | null;
  initialSections?: RenderedSection[];
  className?: string;
}

export function ContentSections({
  scope = 'product',
  productSku = null,
  target = null,
  previewToken = null,
  initialSections,
  className = 'pdp-content-sections',
}: ContentSectionsProps) {
  const enabled =
    initialSections !== undefined || isContentEngineEnabled() || Boolean(previewToken);
  const { channelSlug, languageCode } = useLocale();
  const { auth } = useContentAccessToken();
  const authKey = auth?.accessToken ? 'auth' : 'anon';
  const [sections, setSections] = useState<RenderedSection[]>(initialSections ?? []);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const hydratedAuth = useRef<string | null>(null);

  useEffect(() => {
    if (initialSections !== undefined) {
      setSections(initialSections);
      hydratedAuth.current = null;
      return;
    }
    if (!enabled || (scope === 'product' && !productSku && !previewToken)) {
      setSections([]);
      return;
    }
    let cancelled = false;
    setSections([]);

    void (async () => {
      try {
        if (previewToken) {
          const page = await fetchContentPreview(previewToken);
          const slot: ContentSlot = {
            type: page.type.key,
            key: page.type.key,
            label: page.type.name,
            renderer: page.type.renderer || 'rich_text',
            position: 1,
            displayMode: 'section',
          };
          if (!cancelled && page.entries.length) setSections([{ slot, page }]);
          return;
        }
        const loaded = await loadContentSections({
          scope,
          productSku,
          target,
          channel: channelSlug,
          locale: languageCode,
          includeReviews: false,
          auth,
        });
        if (!cancelled) {
          setSections(loaded);
          hydratedAuth.current = authKey;
        }
      } catch {
        if (!cancelled) setSections([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, scope, productSku, target, previewToken, initialSections, channelSlug, languageCode, auth, authKey]);

  // SSR 首屏匿名 → 登录后补拉私有字段
  useEffect(() => {
    if (!enabled || previewToken || !sections.length) return;
    if (authKey !== 'auth' || !auth?.accessToken) return;
    if (hydratedAuth.current === 'auth') return;
    let cancelled = false;
    void refetchSectionsWithAuth(
      sections,
      { scope, productSku, channel: channelSlug, locale: languageCode },
      auth,
    ).then((next) => {
      if (cancelled) return;
      setSections(next);
      hydratedAuth.current = 'auth';
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, previewToken, authKey, auth, sections, scope, productSku, channelSlug, languageCode]);

  const tabSections = sections.filter((section) => section.slot.displayMode === 'tab');
  const blockSections = sections.filter((section) => section.slot.displayMode !== 'tab');
  const currentTab =
    tabSections.find((section) => section.slot.type === activeTab) || tabSections[0];

  useEffect(() => {
    if (!tabSections.length) {
      if (activeTab !== null) setActiveTab(null);
      return;
    }
    if (!tabSections.some((section) => section.slot.type === activeTab)) {
      setActiveTab(tabSections[0].slot.type);
    }
  }, [sections, activeTab, tabSections]);

  if (!enabled || !sections.length) return null;

  const renderSection = (section: RenderedSection) => {
    const title = section.slot.label || section.page.type.name;
    const body = renderBody(section);
    if (!body) return null;
    if (section.slot.displayMode === 'accordion') {
      return (
        <details
          className="pdp-content-section pdp-content-section--accordion"
          id={`pdp-content-${section.slot.type}`}
          key={section.slot.type}
        >
          <summary className="pdp-content-title">{title}</summary>
          <div className="pdp-content-body">{body}</div>
        </details>
      );
    }
    return (
      <section
        className={`pdp-content-section${section.slot.displayMode === 'sidebar' ? ' pdp-content-section--sidebar' : ''}`}
        id={`pdp-content-${section.slot.type}`}
        key={section.slot.type}
      >
        <h2 className="pdp-content-title">{title}</h2>
        <div className="pdp-content-body">{body}</div>
      </section>
    );
  };

  return (
    <div className={className}>
      {blockSections.map(renderSection)}
      {tabSections.length === 1 ? renderSection(tabSections[0]) : null}
      {tabSections.length > 1 && currentTab ? (
        <section className="pdp-content-section pdp-content-section--tabs">
          <div className="pdp-content-tabbar" role="tablist">
            {tabSections.map((section) => {
              const title = section.slot.label || section.page.type.name;
              const active = section.slot.type === currentTab.slot.type;
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`pdp-content-tab${active ? ' is-active' : ''}`}
                  key={section.slot.type}
                  onClick={() => setActiveTab(section.slot.type)}
                >
                  {title}
                </button>
              );
            })}
          </div>
          <div className="pdp-content-body">{renderBody(currentTab)}</div>
        </section>
      ) : null}
    </div>
  );
}


/** PDP 兼容入口 */
export function ProductContentSections({
  productSku,
  initialSections,
}: {
  productSku: string | null;
  initialSections?: RenderedSection[];
}) {
  return (
    <ContentSections
      scope="product"
      productSku={productSku}
      initialSections={initialSections}
    />
  );
}
