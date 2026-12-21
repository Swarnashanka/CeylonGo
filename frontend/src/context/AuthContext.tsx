import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api, { refreshAccessToken, setAccessToken } from '../lib/api';
import type { AuthResponse, User } from '../lib/types';

interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  country?: string;
}

interface AuthContextValue {
  user: User | null;
  /** 'loading' while the silent session restore is running. */
  status: 'loading' | 'ready';
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Silent session restore: on first load we exchange the HttpOnly refresh
 * cookie for an access token. No token is ever persisted in localStorage,
 * so an XSS bug cannot steal a long lived credential.
 */
let bootPromise: Promise<User | null> | null = null;

function restoreSession(): Promise<User | null> {
  if (!bootPromise) {
    bootPromise = (async () => {
      try {
        const token = await refreshAccessToken();
        if (!token) return null;
        const { data } = await api.get<User>('/auth/me');
        return data;
      } catch {
        setAccessToken(null);
        return null;
      }
    })();
  }
  return bootPromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');

  useEffect(() => {
    let active = true;
    restoreSession().then((restored) => {
      if (!active) return;
      setUser(restored);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('touristpay:session-expired', onExpired);
    return () => window.removeEventListener('touristpay:session-expired', onExpired);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<User> => {
    const { data } = await api.post<AuthResponse>('/auth/register', input);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch {
      // the cookie may already be gone - continue with the local cleanup
    }
    setAccessToken(null);
    setUser(null);
    bootPromise = Promise.resolve(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout, setUser }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
