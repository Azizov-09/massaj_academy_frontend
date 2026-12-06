import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { AuthUser } from '@/entities/user/model/types';
import { configureHttpClientAuth } from '@/shared/api/http-client';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/shared/api/token-store';
import { fetchCurrentUserApi, loginApi, logoutApi, refreshSessionApi } from '../api/auth-api';
import type { NormalizedLoginPayload } from './login-schema';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  login: (payload: NormalizedLoginPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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
    let cancelled = false;

    async function bootstrapAuth() {
      try {
        if (getAccessToken()) {
          const me = await fetchCurrentUserApi();
          if (!cancelled) {
            setUser(me.user);
            setStatus('authenticated');
          }
          return;
        }

        const refreshed = await refreshSessionApi();
        if (!cancelled) {
          setAccessToken(refreshed.accessToken);
          setUser(refreshed.user);
          setStatus('authenticated');
        }
      } catch {
        if (!cancelled) {
          clearAccessToken();
          setUser(null);
          setStatus('unauthenticated');
        }
      }
    }

    void bootstrapAuth();

    return () => {
      cancelled = true;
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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
