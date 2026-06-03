const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem('hackflow-auth');
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = true, headers: extraHeaders, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(extraHeaders as Record<string, string>),
  };

  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new ApiError(errorBody.message || 'Request failed', res.status, errorBody.code);
  }

  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  // Unwrap standard { status: 'success', data } envelope from backend
  if (json && json.status === 'success' && 'data' in json) {
    return json.data as T;
  }
  return json as T;
}

type ApiOptions = RequestInit & { auth?: boolean };

export const api = {
  get: <T>(endpoint: string, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { method: 'GET', ...options }),

  post: <T>(endpoint: string, body: unknown, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { method: 'POST', body: JSON.stringify(body), ...options }),

  put: <T>(endpoint: string, body: unknown, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options }),

  patch: <T>(endpoint: string, body: unknown, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body), ...options }),

  delete: <T>(endpoint: string, options?: ApiOptions) =>
    apiRequest<T>(endpoint, { method: 'DELETE', ...options }),

  /**
   * Multipart upload — bypasses the JSON Content-Type so the browser sets the
   * multipart boundary correctly. Returns the parsed JSON body like other helpers.
   */
  upload: async <T>(endpoint: string, file: File, fieldName = 'file'): Promise<T> => {
    const form = new FormData();
    form.append(fieldName, file);
    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}${endpoint}`, { method: 'POST', headers, body: form });
    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({ message: 'Upload failed' }));
      throw new ApiError(errorBody.message || 'Upload failed', res.status, errorBody.code);
    }
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (json && json.status === 'success' && 'data' in json) {
      return json.data as T;
    }
    return json as T;
  },
};

/** Resolve a server-relative upload URL to an absolute one. */
export function absoluteUploadUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:/.test(url)) return url;
  // API_BASE looks like http://localhost:5000/api — strip the trailing /api for static files.
  const origin = API_BASE.replace(/\/api\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}
