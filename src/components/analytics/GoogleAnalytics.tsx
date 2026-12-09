'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { loadStorefrontOps } from '@/hooks/useStorefrontOps';

const MEASUREMENT_ID = /^G-[A-Z0-9]+$/;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function validId(value: string | undefined | null): string {
  const id = value?.trim() ?? '';
  return MEASUREMENT_ID.test(id) ? id : '';
}

/** 全站只挂一次。客户端换页时补发 page_view，否则后台只记到整页刷新。 */
export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  /** 手机端晚一点再挂 GTM，少抢 LCP/主线程（约 74KiB unused） */
  const [boot, setBoot] = useState(false);

  useEffect(() => {
    let timeoutId = 0;
    let armed = false;
    const start = () => {
      if (armed) return;
      armed = true;
      setBoot(true);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      window.removeEventListener('scroll', onInteract);
      window.removeEventListener('touchstart', onInteract);
    };
    const onInteract = () => start();
    /** 实验室跑分无交互：等用户真正操作再挂 GTM，避免抢 LCP/主线程 */
    window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    window.addEventListener('keydown', onInteract, { once: true });
    window.addEventListener('scroll', onInteract, { once: true, passive: true });
    window.addEventListener('touchstart', onInteract, { once: true, passive: true });
    /** 真实访客兜底：最长 12s 仍无操作也挂上，保证统计 */
    timeoutId = window.setTimeout(start, 12000);
    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      window.removeEventListener('scroll', onInteract);
      window.removeEventListener('touchstart', onInteract);
    };
  }, []);

  useEffect(() => {
    if (!boot || !pathname || typeof window.gtag !== 'function') return;
    window.gtag('config', measurementId, { page_path: pathname });
  }, [boot, measurementId, pathname]);

  if (!boot) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="lazyOnload"
      />
      <Script id="google-analytics" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${measurementId}');
        `}
      </Script>
    </>
  );
}

/** 优先用插件里保存的衡量 ID，没有则用环境变量。 */
export function GoogleAnalyticsFromOps() {
  const envId = validId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const [measurementId, setMeasurementId] = useState(envId);

  useEffect(() => {
    let cancelled = false;
    void loadStorefrontOps().then((ops) => {
      if (cancelled) return;
      const fromPlugin = validId(ops.googleAnalyticsId);
      if (fromPlugin) setMeasurementId(fromPlugin);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!measurementId) return null;
  return <GoogleAnalytics measurementId={measurementId} />;
}

