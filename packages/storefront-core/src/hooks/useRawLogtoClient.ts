'use client';

import { useLogto } from '@logto/react';
import { getStorefrontLogtoClientOrNull } from '@/lib/auth/logto-client';
import { useAuthSession } from '@/contexts/AuthSessionContext';

/**
 * 绕过 useLogto() 的 proxy（会吞掉 getAccessToken 抛出的 invalid_grant 等错误）。
 * 客户端尚未初始化时返回 null，不要在渲染期抛错。
 */
export function useRawLogtoClient() {
  const { isAuthenticated, isLoading: logtoLoading } = useLogto();
  const { forceLoggedOut, invalidateSession } = useAuthSession();
  const client = getStorefrontLogtoClientOrNull();

  return {
    client,
    isAuthenticated: isAuthenticated && !forceLoggedOut,
    isLoading: logtoLoading,
    invalidateSession,
  };
}
