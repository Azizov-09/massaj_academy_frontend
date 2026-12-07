import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import type { AuthUser } from '@/entities/user/model/types';
import { configureHttpClientAuth } from '@/shared/api/http-client';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/shared/api/token-store';
import { fetchCurrentUserApi, loginApi, logoutApi, refreshSessionApi } from '../api/auth-api';
import type { NormalizedLoginPayload } from './login-schema';
import { AuthContext, type AuthContextValue, type AuthStatus } from './use-auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const resetSession = useCallback(() => {
    clearAccessToken();
    setUser(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    configureHttpClientAuth({
      onRefreshToken: async () => {
        try {
          const response = await refreshSessionApi();
          setAccessToken(response.accessToken);
          setUser(response.user);
          setStatus('authenticated');
          return response.accessToken;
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
            setUser(me.user);
            setStatus('authenticated');
          }
          return;
        }

        const refreshed = await refreshSessionApi(controller.signal);
        if (!controller.signal.aborted) {
          setAccessToken(refreshed.accessToken);
          setUser(refreshed.user);
          setStatus('authenticated');
        }
      } catch {
        if (!controller.signal.aborted) {
          clearAccessToken();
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
      setAccessToken(response.accessToken);
      setUser(response.user);
      setStatus('authenticated');
      return response.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Logout must always clear client session even if network call fails
    } finally {
      resetSession();
    }
  }, [resetSession]);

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
