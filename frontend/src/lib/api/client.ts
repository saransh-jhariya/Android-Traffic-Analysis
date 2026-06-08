const API_BASE_URL =
  typeof window !== 'undefined'
    ? (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000')
    : 'http://localhost:8000';

interface ApiOptions extends Omit<RequestInit, 'method' | 'body'> {
  params?: Record<string, string | number | boolean | undefined>;
}

function buildUrl(url: string, params?: Record<string, string | number | boolean | undefined>): string {
  const fullUrl = `${API_BASE_URL}${url}`;
  if (!params) return fullUrl;

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `${fullUrl}?${qs}` : fullUrl;
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('traffiq_token');
}

export async function apiClient<T>(
  method: string,
  url: string,
  data?: unknown,
  options?: ApiOptions,
): Promise<T> {
  const token = getToken();
  const { params, ...fetchOptions } = options ?? {};

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers as Record<string, string> ?? {}),
  };

  const config: RequestInit = {
    method,
    headers,
    ...fetchOptions,
    ...(data ? { body: JSON.stringify(data) } : {}),
  };

  const response = await fetch(buildUrl(url, params), config);

  if (response.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('traffiq_token');
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unknown error');
    throw new Error(`API Error ${response.status}: ${errorBody}`);
  }

  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

export function apiGet<T>(url: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
  return apiClient<T>('GET', url, undefined, { params });
}

export function apiPost<T>(url: string, data?: unknown): Promise<T> {
  return apiClient<T>('POST', url, data);
}

export function apiPatch<T>(url: string, data?: unknown): Promise<T> {
  return apiClient<T>('PATCH', url, data);
}

export function apiDelete<T = void>(url: string): Promise<T> {
  return apiClient<T>('DELETE', url);
}

export async function apiUpload<T>(url: string, file: File, fieldName = 'file'): Promise<T> {
  const token = getToken();
  const formData = new FormData();
  formData.append(fieldName, file);

  const response = await fetch(`${API_BASE_URL}${url}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (response.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('traffiq_token');
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unknown error');
    throw new Error(`Upload Error ${response.status}: ${errorBody}`);
  }

  return response.json() as Promise<T>;
}
