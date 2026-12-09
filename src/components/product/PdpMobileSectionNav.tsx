'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@/i18n';

type TabId =
  | 'pdp-product'
  | 'pdp-reviews'
  | 'pdp-color'
  | 'pdp-specs'
  | 'pdp-details'
  | 'pdp-faq';

type TabItem = {
  id: TabId;
  label: string;
};

type PdpMobileSectionNavProps = {
  hasFlavors: boolean;
  hasSpecs: boolean;
};

const LOCK_MS = 1000;

function sectionEl(id: TabId): HTMLElement | null {
  const el = document.getElementById(id);
  if (el) return el;
  if (id === 'pdp-color') return document.getElementById('pdp-flavors');
  // 「详情」Tab：优先 Specs，没有则滚到 SEO 详细描述
  if (id === 'pdp-specs') {
    return (
      document.getElementById('pdp-specs') ??
      document.getElementById('pdp-details')
    );
  }
  return null;
}

function stickyOffset(): number {
  const head = document.querySelector('.site-chrome-head');
  const tabs = document.querySelector('.pdp-mobile-tabs');
  const headH = head?.getBoundingClientRect().height ?? 72;
  const tabsH = tabs?.getBoundingClientRect().height ?? 44;
  return headH + tabsH + 8;
}

/** 页面区块从上到下的真实顺序（用于滚动高亮，勿与 Tab 展示顺序混淆） */
const PAGE_ORDER: TabId[] = [
  'pdp-product',
  'pdp-color',
  'pdp-specs',
  'pdp-details',
  'pdp-reviews',
  'pdp-faq',
];

/** 手机详情顶部锚点 Tab：商品 / 评价 / 口味 / 详情 */
export function PdpMobileSectionNav({
  hasFlavors,
  hasSpecs,
}: PdpMobileSectionNavProps) {
  const { t } = useTranslation();
  const [active, setActive] = useState<TabId>('pdp-product');
  const lockUntilRef = useRef(0);

  const tabs = useMemo<TabItem[]>(() => {
    const list: TabItem[] = [
      { id: 'pdp-product', label: t('productDetail.tabProduct') },
      { id: 'pdp-reviews', label: t('productDetail.tabReviews') },
    ];
    if (hasFlavors) {
      list.push({ id: 'pdp-color', label: t('productDetail.tabFlavors') });
    }
    list.push({
      id: hasSpecs ? 'pdp-specs' : 'pdp-faq',
      label: t('productDetail.tabDetails'),
    });
    return list;
  }, [t, hasFlavors, hasSpecs]);

  const scrollToTab = useCallback((id: TabId) => {
    const el = sectionEl(id);
    if (!el) return;
    // 先锁高亮，避免 smooth scroll 过程中被滚动监听改回「口味」
    setActive(id);
    lockUntilRef.current = Date.now() + LOCK_MS;
    requestAnimationFrame(() => {
      const top =
        el.getBoundingClientRect().top + window.scrollY - stickyOffset();
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    const presentIds = new Set(tabs.map((tab) => tab.id));
    const onScroll = () => {
      if (Date.now() < lockUntilRef.current) return;
      const ordered = PAGE_ORDER.filter((id) => presentIds.has(id));
      const offset = stickyOffset();
      let current: TabId = ordered[0] ?? 'pdp-product';
      for (const id of ordered) {
        const el = sectionEl(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - offset <= 12) {
          current = id;
        }
      }
      setActive((prev) => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [tabs]);

  return (
    <nav className="pdp-mobile-tabs" aria-label={t('productDetail.tabNav')}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`pdp-mobile-tab${active === tab.id ? ' is-active' : ''}`}
          onClick={() => scrollToTab(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
