'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** 自动消失的轻量提示，供加购、分享、购物车等场景复用 */
export function useTimedToast(defaultDuration = 2800) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMessage(null);
  }, []);

  const show = useCallback(
    (text: string, duration = defaultDuration) => {
      setMessage(text);
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setMessage(null);
      }, duration);
    },
    [defaultDuration],
  );

  useEffect(
    () => () => {
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
      }
    },
    [],
  );

  return { message, show, dismiss };
}
