'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const ReviewComposer = dynamic(
  () =>
    import('@/components/product/ReviewComposer').then((m) => ({
      default: m.ReviewComposer,
    })),
  { ssr: false },
);

interface LazyReviewComposerProps {
  productSku: string;
  productSlug: string;
  productName: string;
  onSubmitted?: () => void;
}

/**
 * 滚到评论区再挂载 ReviewComposer，避免首屏打 can-review（拉整份订单，7s+）
 */
export function LazyReviewComposer(props: LazyReviewComposerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;

    const el = hostRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setVisible(true), 3000);
      return () => window.clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px 0px', threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={hostRef} className="rv-composer-slot">
      {visible ? (
        <ReviewComposer {...props} />
      ) : (
        <div className="rv-composer-placeholder" aria-hidden="true" />
      )}
    </div>
  );
}
