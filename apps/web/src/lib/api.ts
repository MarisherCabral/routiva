import { z } from 'zod';
import { previewData } from './preview';
import { Transit } from './transit';

export const PREVIEW = import.meta.env.MODE === 'preview';

export const Location = z.object({ id: z.string(), name: z.string(), kind: z.string(), area: z.string(), isSample: z.boolean() });
export const Report = z.object({ id: z.string(), category: z.string(), description: z.string(), placeLabel: z.string(),
  status: z.string(), createdAt: z.string(), isSample: z.boolean() });
export const User = z.object({ displayName: z.string(), email: z.string(), roles: z.array(z.string()) });
const Session = z.object({ user: User.nullable(), csrfToken: z.string().optional() });

export type Location = z.infer<typeof Location>;
export type Report = z.infer<typeof Report>;

// The CSRF token lives in memory only; the session itself is an HttpOnly cookie.
let csrfToken = '';

async function request(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<unknown> {
  if (PREVIEW) return previewData(path);
  const res = await fetch(`/api${path}`, { method, credentials: 'same-origin', signal: AbortSignal.timeout(10_000),
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  if (res.status === 204) return null;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? 'Routiva could not be reached. Try again.');
  return data;
}

const session = (raw: unknown) => {
  const s = Session.parse(raw);
  csrfToken = s.csrfToken ?? '';
  return s.user;
};

export const api = {
  locations: async (q: string) => z.object({ items: z.array(Location) }).parse(await request(`/locations?q=${encodeURIComponent(q)}`)).items,
  transit: async () => Transit.parse(await request('/transit')),
  reports: async () => z.object({ items: z.array(Report) }).parse(await request('/reports/recent')).items,
  me: async () => session(await request('/auth/me')),
  login: async (body: { email: string; password: string }) => session(await request('/auth/login', body)),
  register: async (body: { email: string; password: string; displayName: string }) => session(await request('/auth/register', body)),
  logout: async () => { await request('/auth/logout', undefined, 'POST'); csrfToken = ''; },
};
