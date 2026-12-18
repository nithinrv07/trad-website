import { API_URL } from '../config';
import { accessToken } from './supabase';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
  /** True when the API or one of its services simply isn't available on this deployment. */
  get unavailable() {
    return this.status === 0 || this.status === 404 || this.status === 502 || this.status === 503 || this.status === 504;
  }
}

interface Options {
  method?: string;
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  if (opts.auth) {
    const token = await accessToken();
    if (!token) throw new ApiError(401, 'Please sign in to continue.', 'auth_required');
    headers.Authorization = `Bearer ${token}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20000);
  opts.signal?.addEventListener('abort', () => controller.abort());
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: opts.method ?? (body ? 'POST' : 'GET'), headers, body, signal: controller.signal });
  } catch {
    throw new ApiError(0, 'We could not reach the gallery server. Check your connection and try again.', 'network');
  } finally {
    clearTimeout(timer);
  }
  const type = res.headers.get('content-type') ?? '';
  const data = type.includes('application/json') ? await res.json().catch(() => null) : null;
  if (!res.ok || (!type.includes('application/json') && res.status !== 204)) {
    const message =
      (data && typeof data === 'object' && 'error' in data && String((data as { error: unknown }).error)) ||
      (res.status === 404 || !type.includes('application/json')
        ? 'The gallery server is not connected on this deployment yet.'
        : `Request failed (${res.status}).`);
    throw new ApiError(res.ok ? 503 : res.status, message, (data as { code?: string } | null)?.code ?? (res.ok ? 'not_json' : undefined));
  }
  return data as T;
}
