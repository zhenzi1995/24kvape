'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import type { ContentAuth } from '@/lib/content/client';

/**
 * 内容引擎登录读：拿到 Logto accessToken（失败则当作匿名）。
 */
export function useContentAccessToken(): {
  auth: ContentAuth | undefined;
  isAuthenticated: boolean;
  ready: boolean;
} {
  const { client, isAuthenticated, isLoading } = useRawLogtoClient();
  const [auth, setAuth] = useState<ContentAuth | undefined>(undefined);
  const [ready, setReady] = useState(!isLoading);

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !client) {
      setAuth(undefined);
      setReady(true);
      return;
    }
    try {
      const accessToken = await client.getAccessToken();
      setAuth(accessToken ? { accessToken } : undefined);
    } catch {
      setAuth(undefined);
    } finally {
      setReady(true);
    }
  }, [client, isAuthenticated]);

  useEffect(() => {
    if (isLoading) {
      setReady(false);
      return;
    }
    void refresh();
  }, [isLoading, refresh]);

  return { auth, isAuthenticated, ready };
}
