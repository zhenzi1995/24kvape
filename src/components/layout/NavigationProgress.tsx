'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

function isSameOriginNav(href: string): boolean {
  if (!href || href.startsWith('#') || href.startsWith('javascript:')) return false;
  try {
    const url = new URL(href, window.location.href);
    return (
      url.origin === window.location.origin &&
      (url.pathname !== window.location.pathname || url.search !== window.location.search)
    );
  } catch {
    return false;
  }
}

/** 路由切换时顶部细进度条：节点常驻，避免 mount/unmount 触发 removeChild */
export function NavigationProgress() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const timerRef = useRef<number | null>(null);

  const startProgress = () => {
    setActive(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setActive(false), 480);
  };

  useEffect(() => {
    startProgress();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [pathname]);

  useEffect(() => {
    const onNavIntent = (event: Event) => {
      const anchor = (event.target as Element | null)?.closest('a');
      if (!anchor || (anchor as HTMLAnchorElement).target === '_blank') return;
      const href = anchor.getAttribute('href');
      if (href && isSameOriginNav(href)) startProgress();
    };

    document.addEventListener('pointerdown', onNavIntent, true);
    document.addEventListener('click', onNavIntent, true);
    return () => {
      document.removeEventListener('pointerdown', onNavIntent, true);
      document.removeEventListener('click', onNavIntent, true);
    };
  }, []);

  return (
    <div
      className="route-progress"
      aria-hidden="true"
      data-active={active ? '1' : '0'}
      style={{
        opacity: active ? 1 : 0,
        pointerEvents: 'none',
        visibility: active ? 'visible' : 'hidden',
      }}
    />
  );
}
