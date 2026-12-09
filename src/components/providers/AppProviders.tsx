'use client';

import { LogtoProvider, type LogtoConfig } from '@logto/react';
import { LOGTO_APP_ID, LOGTO_ENDPOINT } from '@/lib/config';
import { StorefrontLogtoClient } from '@/lib/auth/logto-client';
import { AuthSessionProvider } from '@/contexts/AuthSessionContext';

const logtoConfig: LogtoConfig = {
  endpoint: LOGTO_ENDPOINT,
  appId: LOGTO_APP_ID,
  scopes: ['openid', 'profile', 'email'],
};

/** 根级仅挂登录会话；Locale/Cart 放到 SiteLayout（MarketPath 之内）避免水合不一致 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <LogtoProvider config={logtoConfig} LogtoClientClass={StorefrontLogtoClient}>
      <AuthSessionProvider>{children}</AuthSessionProvider>
    </LogtoProvider>
  );
}
