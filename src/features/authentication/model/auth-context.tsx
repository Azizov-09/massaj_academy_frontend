import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useState, useRef } from 'react';
import type { AuthUser } from '@/entities/user/model/types';
import { configureHttpClientAuth } from '@/shared/api/http-client';
import {
  clearAccessToken,
  clearCsrfToken,
  getAccessToken,
  getCsrfToken,
  setAccessToken,
  setCsrfToken,
} from '@/shared/api/token-store';
import { fetchCurrentUserApi, loginApi, logoutApi, refreshSessionApi } from '../api/auth-api';
import { useToast } from '@/shared/ui/use-toast';
import type { NormalizedLoginPayload } from './login-schema';
import { AuthContext, type AuthContextValue, type AuthStatus } from './use-auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const generation = useRef(0);

  const resetSession = useCallback(() => {
    generation.current++;
    clearAccessToken();
    clearCsrfToken();
    setUser(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'ma_csrf_token' && event.newValue === null) resetSession();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resetSession]);

  useEffect(() => {
    configureHttpClientAuth({
      onRefreshToken: async () => {
        const started = generation.current;
        try {
          const tokens = await refreshSessionApi();
          const me = await fetchCurrentUserApi();
          if (started !== generation.current) return null;
          setUser(me);
          setStatus('authenticated');
          return tokens.accessToken;
        } catch {
          return null;
        }
      },
      onUnauthorized: () => {
        resetSession();
      },
    });
  }, [resetSession]);

  useEffect(() => {
    const controller = new AbortController();

    async function bootstrapAuth() {
      try {
        if (getAccessToken()) {
          const me = await fetchCurrentUserApi(controller.signal);
          if (!controller.signal.aborted) {
            setUser(me);
            setStatus('authenticated');
          }
          return;
        }

        if (!getCsrfToken()) {
          if (!controller.signal.aborted) {
            setUser(null);
            setStatus('unauthenticated');
          }
          return;
        }

        await refreshSessionApi();
        const me = await fetchCurrentUserApi(controller.signal);
        if (!controller.signal.aborted) {
          setUser(me);
          setStatus('authenticated');
        }
      } catch {
        if (!controller.signal.aborted) {
          clearAccessToken();
          clearCsrfToken();
          setUser(null);
          setStatus('unauthenticated');
        }
      }
    }

    void bootstrapAuth();

    return () => {
      controller.abort();
    };
  }, []);

  const login = useCallback(
    async (payload: NormalizedLoginPayload): Promise<AuthUser> => {
      const response = await loginApi(payload);
      queryClient.clear();
      setAccessToken(response.tokens.accessToken);
      setCsrfToken(response.tokens.csrfToken);
      setUser(response.user);
      setStatus('authenticated');
      return response.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    generation.current++;
    setUser(null);
    setStatus('loading');
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      if (getCsrfToken()) {
        await logoutApi();
      }
    } catch {
      toast.error(
        'Server sessiyasini yopib bo‘lmadi',
        'Mahalliy hisobdan chiqildi. Aloqa tiklangach qayta kiring va chiqing.',
      );
    } finally {
      resetSession();
    }
  }, [resetSession, toast, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      login,
      logout,
    }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
