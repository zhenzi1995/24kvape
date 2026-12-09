'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isLogtoRequestError } from '@logto/js';
import { resolveSaleorToken } from '@/lib/saleor/auth';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import { useLocale } from '@/contexts/LocaleContext';
import { translate } from '@/i18n/translate';
import {
  createContext,
  useContext,
} from 'react';
import { brandKey } from '@/config/brand';

interface SaleorAuthContextValue {
  token: string | null;
  ready: boolean;
  loading: boolean;
  error: string | null;
  ensureToken: () => Promise<string | null>;
  retryAuth: () => Promise<string | null>;
}

const SaleorAuthContext = createContext<SaleorAuthContextValue>({
  token: null,
  ready: true,
  loading: false,
  error: null,
  ensureToken: async () => null,
  retryAuth: async () => null,
});

const GRANT_INVALID_KEY = brandKey('logto-grant-invalid');

let globalInflight: Promise<string | null> | null = null;

function readGrantInvalidFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(GRANT_INVALID_KEY) === '1';
}

function markGrantInvalidFlag() {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(GRANT_INVALID_KEY, '1');
  }
}

function clearGrantInvalidFlag() {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(GRANT_INVALID_KEY);
  }
}

function isInvalidGrantError(err: unknown): boolean {
  if (!err) return false;

  const inspect = (value: unknown): boolean => {
    if (!value || typeof value !== 'object') return false;
    const e = value as {
      name?: string;
      code?: string;
      message?: string;
      error?: string;
      error_description?: string;
      cause?: unknown;
    };

    if (
      e.code === 'oidc.invalid_grant' ||
      e.error === 'invalid_grant' ||
      /invalid_grant|grant request is invalid/i.test(e.message ?? '') ||
      /invalid_grant|grant request is invalid/i.test(e.error_description ?? '')
    ) {
      return true;
    }

    if (e.cause) return inspect(e.cause);
    return false;
  };

  if (isLogtoRequestError(err)) return inspect(err);
  if (err instanceof Error) {
    if (/invalid_grant|grant request is invalid/i.test(err.message)) return true;
  }

  return inspect(err);
}

function isTransientAuthError(err: unknown): boolean {
  if (isInvalidGrantError(err)) return false;

  if (typeof err === 'object' && err) {
    const e = err as { name?: string; code?: string; message?: string };
    if (e.name === 'LogtoError' && e.code === 'unexpected_response_error') {
      return true;
    }
    if (e.name === 'LogtoRequestError') {
      return !isInvalidGrantError(err);
    }
  }

  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err && 'message' in err
        ? String((err as { message?: string }).message)
        : String(err);

  return /502|503|504|unexpected response|network|fetch failed|logto_unreachable|logto_empty/i.test(
    msg,
  );
}

type TokenResult =
  | { ok: true; token: string }
  | { ok: false; invalidGrant: boolean; transient: boolean };

async function safeGetToken(
  getter: () => Promise<string | null | undefined>,
): Promise<TokenResult> {
  try {
    const value = await getter();
    if (value) return { ok: true, token: value };
    return { ok: false, invalidGrant: false, transient: false };
  } catch (err) {
    if (isInvalidGrantError(err)) {
      return { ok: false, invalidGrant: true, transient: false };
    }
    return {
      ok: false,
      invalidGrant: false,
      transient: isTransientAuthError(err),
    };
  }
}

export function SaleorAuthProvider({ children }: { children: React.ReactNode }) {
  const { client, isAuthenticated, isLoading: logtoLoading, invalidateSession } =
    useRawLogtoClient();
  const { languageCode } = useLocale();

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authRequested, setAuthRequested] = useState(false);
  const grantInvalidRef = useRef(readGrantInvalidFlag());
  const lastGoodTokenRef = useRef<string | null>(null);
  const syncFailedRef = useRef(false);

  const handleInvalidGrant = useCallback(async () => {
    grantInvalidRef.current = true;
    syncFailedRef.current = true;
    markGrantInvalidFlag();
    lastGoodTokenRef.current = null;
    globalInflight = null;
    setToken(null);
    setError(translate(languageCode, 'auth.sessionExpired'));
    await client?.clearAllTokens().catch(() => undefined);
    invalidateSession();
  }, [client, invalidateSession, languageCode]);

  const syncSaleorToken = useCallback(async (): Promise<string | null> => {
    if (!isAuthenticated) return null;
    if (!client) {
      setError(translate(languageCode, 'auth.sessionExpired'));
      return null;
    }

    if (grantInvalidRef.current || readGrantInvalidFlag()) {
      grantInvalidRef.current = true;
      setError(translate(languageCode, 'auth.sessionExpired'));
      invalidateSession();
      return null;
    }

    if (globalInflight) return globalInflight;

    const logto = client;
    const task = (async () => {
      setLoading(true);
      setError(null);

      try {
        const accessResult = await safeGetToken(() => logto.getAccessToken());

        if (!accessResult.ok) {
          if (accessResult.invalidGrant) {
            await handleInvalidGrant();
            return null;
          }
          if (accessResult.transient && lastGoodTokenRef.current) {
            setToken(lastGoodTokenRef.current);
            return lastGoodTokenRef.current;
          }
          syncFailedRef.current = true;
          setError(translate(languageCode, 'auth.tokenFailed'));
          return lastGoodTokenRef.current;
        }

        const idResult = await safeGetToken(() => logto.getIdToken());
        const idToken = idResult.ok ? idResult.token : undefined;

        const tokens = await resolveSaleorToken(accessResult.token, idToken);
        if (!tokens?.token) {
          syncFailedRef.current = true;
          setError(translate(languageCode, 'auth.syncFailed'));
          return lastGoodTokenRef.current;
        }

        syncFailedRef.current = false;
        clearGrantInvalidFlag();
        grantInvalidRef.current = false;
        setToken(tokens.token);
        lastGoodTokenRef.current = tokens.token;
        setError(null);
        return tokens.token;
      } catch (err) {
        if (isInvalidGrantError(err)) {
          await handleInvalidGrant();
          return null;
        }
        syncFailedRef.current = true;
        setError(translate(languageCode, 'auth.syncFailed'));
        return lastGoodTokenRef.current;
      } finally {
        setLoading(false);
        globalInflight = null;
      }
    })();

    globalInflight = task;
    return task;
  }, [isAuthenticated, client, handleInvalidGrant, invalidateSession, languageCode]);

  const ensureToken = useCallback(async (): Promise<string | null> => {
    if (!isAuthenticated || logtoLoading) return null;
    if (token) return token;
    if (grantInvalidRef.current || readGrantInvalidFlag()) return null;
    if (syncFailedRef.current) return null;

    setAuthRequested(true);
    return syncSaleorToken();
  }, [isAuthenticated, logtoLoading, token, syncSaleorToken]);

  const retryAuth = useCallback(async (): Promise<string | null> => {
    if (grantInvalidRef.current || readGrantInvalidFlag()) return null;
    if (!isAuthenticated || logtoLoading) return null;
    if (token) return token;

    syncFailedRef.current = false;
    globalInflight = null;
    setAuthRequested(true);
    return syncSaleorToken();
  }, [isAuthenticated, logtoLoading, token, syncSaleorToken]);

  useEffect(() => {
    if (logtoLoading) return;

    if (!isAuthenticated) {
      syncFailedRef.current = false;
      globalInflight = null;
      lastGoodTokenRef.current = null;
      setAuthRequested(false);
      setToken(null);
      setError(null);
      setLoading(false);
    }
  }, [isAuthenticated, logtoLoading]);

  const ready =
    !isAuthenticated ||
    (!logtoLoading &&
      (!authRequested || (!loading && (token !== null || error !== null))));

  const value = useMemo(
    () => ({
      token,
      ready,
      loading: loading || logtoLoading,
      error,
      ensureToken,
      retryAuth,
    }),
    [token, ready, loading, logtoLoading, error, ensureToken, retryAuth],
  );

  return (
    <SaleorAuthContext.Provider value={value}>
      {children}
    </SaleorAuthContext.Provider>
  );
}

export function useSaleorAuth() {
  return useContext(SaleorAuthContext);
}
