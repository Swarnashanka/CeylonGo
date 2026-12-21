import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody } from './types';

/**
 * Empty by default: the app calls its own origin (`/api`), which Vite proxies
 * in development and the production server proxies in deployment. Set
 * `VITE_API_BASE_URL` to a full URL only when the API is served elsewhere.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/**
 * Access token lives only in memory; the refresh token is an HttpOnly cookie
 * issued by the backend. Nothing sensitive is written to localStorage.
 */
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

const client = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const existing = config.headers.get('Authorization');
  if (accessToken && !existing) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

/** Exchanges the HttpOnly refresh cookie for a new access token. */
export async function refreshAccessToken(): Promise<string | null> {
  const response = await axios.post<AuthPayload>(
    `${API_BASE_URL}/api/auth/refresh`,
    {},
    { withCredentials: true, timeout: 15000 },
  );
  setAccessToken(response.data.accessToken);
  return response.data.accessToken;
}

interface AuthPayload {
  accessToken: string;
  expiresIn: number;
}

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const url = config?.url ?? '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      try {
        if (!refreshInFlight) {
          refreshInFlight = refreshAccessToken().finally(() => {
            refreshInFlight = null;
          });
        }
        const token = await refreshInFlight;
        if (token) {
          config.headers.set('Authorization', `Bearer ${token}`);
          return client(config);
        }
      } catch {
        // refresh failed - fall through to logout below
      }
      setAccessToken(null);
      window.dispatchEvent(new CustomEvent('ceylongo:session-expired'));
    }

    return Promise.reject(error);
  },
);

/** Human readable message extracted from the API error envelope. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (body?.fieldErrors) {
      const first = Object.values(body.fieldErrors)[0];
      if (first) return first;
    }
    if (body?.message) return body.message;
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Cannot reach the server. Please check your connection.';
    }
    if (error.response.status === 401) return 'Please sign in to continue.';
    if (error.response.status === 403) return 'You do not have permission to do that.';
  }
  return 'Something went wrong. Please try again.';
}

/** Per-field validation messages from the API, keyed by field name. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    return body?.fieldErrors ?? {};
  }
  return {};
}

export function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export default client;
