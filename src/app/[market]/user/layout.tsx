'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AccountShell } from '@/components/account/AccountShell';
import { SignInCallbackHandler } from '@/components/auth/SignInCallbackHandler';
import { LoginLoading } from '@/components/auth/LoginLayout';
import '@/styles/account.css';
import '@/styles/locale-modal.css';
import '@/styles/login.css';

function UserLayoutContent({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const hasOAuthCallback =
    searchParams.has('code') &&
    searchParams.has('state') &&
    !searchParams.has('error');

  return (
    <>
      <SignInCallbackHandler />
      {hasOAuthCallback ? (
        <div className="login-inline">
          <LoginLoading />
        </div>
      ) : (
        <AccountShell>{children}</AccountShell>
      )}
    </>
  );
}

/** 个人中心首页公开可进（帮助/关于/政策给爬虫）；登录只挡订单等子页 */
export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <AccountShell>
          <div className="login-inline">
            <LoginLoading />
          </div>
        </AccountShell>
      }
    >
      <UserLayoutContent>{children}</UserLayoutContent>
    </Suspense>
  );
}
