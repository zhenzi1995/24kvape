'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

interface AuthSessionContextValue {
  forceLoggedOut: boolean;
  invalidateSession: () => void;
  clearSessionInvalidation: () => void;
}

const AuthSessionContext = createContext<AuthSessionContextValue>({
  forceLoggedOut: false,
  invalidateSession: () => undefined,
  clearSessionInvalidation: () => undefined,
});

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [forceLoggedOut, setForceLoggedOut] = useState(false);

  const invalidateSession = useCallback(() => {
    setForceLoggedOut(true);
  }, []);

  const clearSessionInvalidation = useCallback(() => {
    setForceLoggedOut(false);
  }, []);

  const value = useMemo(
    () => ({
      forceLoggedOut,
      invalidateSession,
      clearSessionInvalidation,
    }),
    [forceLoggedOut, invalidateSession, clearSessionInvalidation],
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession() {
  return useContext(AuthSessionContext);
}
