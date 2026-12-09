'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useHandleSignInCallback } from '@logto/react';
import { useAuthSession } from '@/contexts/AuthSessionContext';
import { LOGTO_APP_ID } from '@/lib/config';
import { consumePostLoginUserPath } from '@/lib/auth/logto-callback';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { brandKey } from '@/config/brand';

function clearSignInSession() {
  const base = `logto:${LOGTO_APP_ID}`;
  sessionStorage.removeItem(`${base}:signInSession`);
  sessionStorage.removeItem(base);
}

interface SignInCallbackHandlerProps {
  redirectTo?: string;
}

export function SignInCallbackHandler({
  redirectTo,
}: SignInCallbackHandlerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { market } = useLocalizedPath();
  const { clearSessionInvalidation } = useAuthSession();
  const finishedRef = useRef(false);
  const redirectToRef = useRef(redirectTo);
  const marketRef = useRef(market);
  redirectToRef.current = redirectTo;
  marketRef.current = market;

  const resolveTarget = () =>
    redirectToRef.current ?? consumePostLoginUserPath(marketRef.current);

  const hasOAuthParams =
    searchParams.has('code') ||
    searchParams.has('error') ||
    searchParams.has('state');

  const { error, isLoading } = useHandleSignInCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(brandKey('logto-grant-invalid'));
    }
    clearSessionInvalidation();
    router.replace(resolveTarget());
  });

  useEffect(() => {
    if (!error || finishedRef.current) return;
    finishedRef.current = true;
    clearSignInSession();
    router.replace(`${resolveTarget()}?auth_error=1`);
  }, [error, router]);

  if (!hasOAuthParams && !isLoading) {
    return null;
  }

  return null;
}

export { clearSignInSession };
