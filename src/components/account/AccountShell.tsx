'use client';

import { AccountSidebar } from '@/components/account/AccountSidebar';
import { stripMarketPrefix } from '@/lib/market/market-path';
import { usePathname } from 'next/navigation';

export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const innerPath = stripMarketPrefix(pathname ?? '/');
  const isOverview = innerPath === '/user';

  return (
    <section
      className={`account${isOverview ? ' account--overview' : ' account--subpage'}`}
    >
      <AccountSidebar />
      <div className="account-main">{children}</div>
    </section>
  );
}
