'use client';

import { useEffect, useState } from 'react';
import { setRuntimeOrderMin } from '@/lib/cart/quantity';
import { api } from '@/sdk';
import {
  DEFAULT_OPS,
  type StorefrontOpsSettings,
} from '@/lib/storefront-ops';

/** 运营配置变化不频繁；SSR 已注入时不再请求，纯客户端页面 5 分钟内复用 */
const CACHE_MS = 5 * 60_000;

let cache: { at: number; settings: StorefrontOpsSettings } | null = null;
let inflight: Promise<StorefrontOpsSettings> | null = null;

function readFresh(): StorefrontOpsSettings | null {
  return cache && Date.now() - cache.at < CACHE_MS ? cache.settings : null;
}

/** 全站唯一的运营配置请求入口（带缓存 + 并发合并） */
export function loadStorefrontOps(): Promise<StorefrontOpsSettings> {
  const fresh = readFresh();
  if (fresh) return Promise.resolve(fresh);
  if (inflight) return inflight;
  inflight = api.shop
    .opsConfig()
    .then((fetched) => {
      if (!fetched) return cache?.settings ?? DEFAULT_OPS;
      setRuntimeOrderMin(fetched.orderMin);
      cache = { at: Date.now(), settings: fetched };
      return fetched;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/**
 * 前台读运营配置。
 * - initial：SSR/静态首屏可用；仍会后台打接口刷新（Banner/秒杀等改完不必重打包）
 */
export function useStorefrontOps(
  initial?: StorefrontOpsSettings | null,
): StorefrontOpsSettings {
  const [settings, setSettings] = useState<StorefrontOpsSettings>(
    () => initial ?? readFresh() ?? DEFAULT_OPS,
  );

  useEffect(() => {
    if (initial) {
      setSettings(initial);
    }
    let cancelled = false;
    // 强制走网络，避免 initial 写入 cache 后 5 分钟内不刷新
    void api.shop.opsConfig().then((fetched) => {
      if (cancelled || !fetched) return;
      setRuntimeOrderMin(fetched.orderMin);
      cache = { at: Date.now(), settings: fetched };
      setSettings(fetched);
    });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  return settings;
}

/**
 * 首页 Banner 专用：等运营配置首包完成再渲染，避免先闪内置默认图再换成动态图。
 * ready=false 时应显示骨架，不要调用 resolveHomeBanners 的默认回退。
 */
export function useStorefrontOpsForBanners(
  initial?: StorefrontOpsSettings | null,
): { settings: StorefrontOpsSettings; ready: boolean } {
  const cached = initial ?? readFresh();
  const [settings, setSettings] = useState<StorefrontOpsSettings>(
    () => cached ?? DEFAULT_OPS,
  );
  const [ready, setReady] = useState(() => Boolean(cached));

  useEffect(() => {
    if (initial) {
      setSettings(initial);
      setReady(true);
    }
    let cancelled = false;
    void api.shop.opsConfig().then((fetched) => {
      if (cancelled) return;
      if (fetched) {
        setRuntimeOrderMin(fetched.orderMin);
        cache = { at: Date.now(), settings: fetched };
        setSettings(fetched);
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  return { settings, ready };
}
