'use client';

import { useEffect, useState } from 'react';

const DESKTOP_MQ = '(min-width: 1025px)';
const NARROW_MQ = '(max-width: 960px)';

/**
 * 通用媒体查询：首帧使用服务端按 UA 推断的 initial（与 SSR 一致，不会水合失败），
 * 挂载后再以真实媒体查询为准并监听变化。
 */
export function useMediaMatch(query: string, initial: boolean) {
  const [matches, setMatches] = useState(initial);

  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [query]);

  return matches;
}

/** 详情页桌面/手机结构切换；缺省按桌面 */
export function useDesktopMediaQuery(initialDesktop = true) {
  return { isDesktop: useMediaMatch(DESKTOP_MQ, initialDesktop) };
}

/** 购物车窄屏（手机）布局；缺省按桌面 */
export function useNarrowLayout(initialNarrow = false) {
  return useMediaMatch(NARROW_MQ, initialNarrow);
}
