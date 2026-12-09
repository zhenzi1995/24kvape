'use client';

import { useEffect, useState } from 'react';

const SEO_API_BASE =
  (process.env.NEXT_PUBLIC_SEO_API_BASE || 'https://24kvape.com/seo').replace(
    /\/$/,
    '',
  );
const SEO_SITE = process.env.NEXT_PUBLIC_SEO_SITE || '24kvape';

/**
 * 从 SEO App 拉取简述 + 详细描述 + TDK（按站点 + 渠道）
 */
export function useProductSeoDetail(slug: string, channelSlug: string) {
  const [brief, setBrief] = useState('');
  const [html, setHtml] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const s = slug.trim();
    const ch = channelSlug.trim();
    if (!s || !ch) {
      setBrief('');
      setHtml('');
      setTitle('');
      setDescription('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    const url =
      `${SEO_API_BASE}/api/public/product-seo` +
      `?slug=${encodeURIComponent(s)}` +
      `&channel=${encodeURIComponent(ch)}` +
      `&site=${encodeURIComponent(SEO_SITE)}`;

    fetch(url)
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          briefDescription?: string;
          detailedDescription?: string;
          title?: string;
          description?: string;
        };
      })
      .then((json) => {
        if (cancelled) return;
        setBrief(String(json?.briefDescription ?? '').trim());
        setHtml(String(json?.detailedDescription ?? '').trim());
        setTitle(String(json?.title ?? '').trim());
        setDescription(String(json?.description ?? '').trim());
      })
      .catch(() => {
        if (!cancelled) {
          setBrief('');
          setHtml('');
          setTitle('');
          setDescription('');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, channelSlug]);

  // 渠道 Title 就位后纠正页签标题（静态 HTML 可能仍是英文模板）
  useEffect(() => {
    if (!title || typeof document === 'undefined') return;
    document.title = title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && description) meta.setAttribute('content', description);
  }, [title, description]);

  return { brief, html, title, description, loading };
}
