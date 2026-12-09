'use client';

import type { ReactNode } from 'react';

/** 分类 Tab 精致小图标 */

export function CatTabIconSpark() {
  return (
    <svg className="cat-tab-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M12 2.8 13.6 9.1 20 10.5l-4.6 4.1L16.8 21 12 18.2 7.2 21l1.4-6.4L4 10.5l6.4-1.4L12 2.8Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CatTabIconFlame() {
  return (
    <svg className="cat-tab-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M12 3.2c1.6 2.2 2.4 3.6 2.4 5.4 0 1.2-.4 2.1-1.1 2.8.9-.2 1.7-1 2.2-2.1.8 1.4 1.3 2.8 1.3 4.2A4.8 4.8 0 0 1 12 20.5 4.8 4.8 0 0 1 7.2 13.5c0-2.6 1.5-4.6 3.2-6.6.4 1.3 1 2.2 1.6 2.8V3.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CatTabIconWave() {
  return (
    <svg className="cat-tab-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M3.5 14.5c1.8-2.2 3.3-3.3 4.6-3.3 1.5 0 2.4 1.1 3.6 1.1s2.2-1.1 3.7-1.1c1.4 0 3 1.2 5.1 3.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M3.5 9.8c1.8-2.2 3.3-3.3 4.6-3.3 1.5 0 2.4 1.1 3.6 1.1s2.2-1.1 3.7-1.1c1.4 0 3 1.2 5.1 3.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CatTabIconBolt() {
  return (
    <svg className="cat-tab-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M13.2 3.5 7.5 13.2h4.1L10.8 20.5l5.8-9.8h-4.2L13.2 3.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CatTabIconSort() {
  return (
    <svg className="cat-tab-ico cat-tab-ico--sort" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M7 5v14M7 5 4.8 7.2M7 5l2.2 2.2M17 19V5M17 19l-2.2-2.2M17 19l2.2-2.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function catTabIconForSlug(slug: string): ReactNode {
  const key = slug.toLowerCase();
  if (/bang|king|blaze/.test(key)) return <CatTabIconFlame />;
  if (/airmez|air|xbeats|fox/.test(key)) return <CatTabIconWave />;
  if (/qq|leader|stoll/.test(key)) return <CatTabIconBolt />;
  return <CatTabIconSpark />;
}
