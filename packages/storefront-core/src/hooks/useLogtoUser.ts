'use client';

import { useLogto } from '@logto/react';
import { useEffect, useState } from 'react';

interface LogtoUser {
  displayName: string;
  email: string;
  picture: string | null;
}

const DEFAULT_USER: LogtoUser = {
  displayName: '用户',
  email: '',
  picture: null,
};

export function useLogtoUser() {
  const { isAuthenticated, getIdTokenClaims } = useLogto();
  const [user, setUser] = useState<LogtoUser>(DEFAULT_USER);

  useEffect(() => {
    if (!isAuthenticated) {
      setUser(DEFAULT_USER);
      return;
    }

    let cancelled = false;
    void getIdTokenClaims().then((claims) => {
      if (cancelled || !claims) return;
      setUser({
        displayName:
          (claims.name as string | undefined) ??
          (claims.username as string | undefined) ??
          '用户',
        email: (claims.email as string | undefined) ?? '',
        picture:
          (claims.picture as string | undefined) ??
          (claims.avatar as string | undefined) ??
          null,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getIdTokenClaims]);

  return user;
}
