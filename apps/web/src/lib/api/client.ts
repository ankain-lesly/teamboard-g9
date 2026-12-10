import { useSessionStore } from '@/stores/useSessionStore';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL?.trim() || '/api/v1'
).replace(/\/+$/, '');

export class ApiClientError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  token?: string | null;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | null | undefined>
): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function extractErrorMessage(
  payload: unknown,
  fallbackStatus: number
): { message: string; errors?: Record<string, string[]> } {
  if (payload && typeof payload === 'object') {
    const obj = payload as {
      message?: unknown;
      errors?: Record<string, string[]>;
    };
    const errors =
      obj.errors && typeof obj.errors === 'object' ? obj.errors : undefined;

    if (errors) {
      const firstFieldErrors = Object.values(errors).find(
        (arr) => Array.isArray(arr) && arr.length > 0
      );
      if (firstFieldErrors?.[0]) {
        return { message: firstFieldErrors[0], errors };
      }
    }

    if (typeof obj.message === 'string' && obj.message.trim()) {
      return { message: obj.message.trim(), errors };
    }
  }

  return { message: `Request failed with status ${fallbackStatus}.` };
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, query, skipAuth = false, signal } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(query)}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = options.token ?? useSessionStore.getState().token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let parsed: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    parsed = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    parsed = text ? { message: text } : null;
  }

  if (!response.ok) {
    const isAuthLoginRoute =
      normalizedPath === '/auth/login' || normalizedPath === '/auth/admin/login';

    if (response.status === 401 && !isAuthLoginRoute && !skipAuth) {
      useSessionStore.getState().logoutSession();
    }

    const { message, errors } = extractErrorMessage(parsed, response.status);
    throw new ApiClientError(message, response.status, errors);
  }

  return parsed as T;
}
