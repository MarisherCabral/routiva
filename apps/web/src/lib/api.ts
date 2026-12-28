import { z } from 'zod';
import { previewData } from './preview';
import { Transit } from './transit';
import { read, write, type NewReport } from './store';

export const PREVIEW = import.meta.env.MODE === 'preview';

export const Location = z.object({ id: z.string(), name: z.string(), kind: z.string(), area: z.string(), isSample: z.boolean() });
export const Report = z.object({ id: z.string(), category: z.string(), description: z.string(), placeLabel: z.string(),
  status: z.string(), createdAt: z.string(), isSample: z.boolean() });
export const CommunityReport = Report.extend({ confirms: z.number(), disputes: z.number(), mine: z.boolean(), myVote: z.boolean().nullable() });
export const Contribution = z.object({ submitted: z.number(), accepted: z.number(), points: z.number(), badges: z.array(z.string()) });
export interface RouteInput { color: string; hex: string; name: string; status: string; places: string[] }
export const User = z.object({ displayName: z.string(), email: z.string(), roles: z.array(z.string()), emailVerified: z.boolean().optional() });
const Session = z.object({ user: User.nullable(), csrfToken: z.string().optional() });

export type Location = z.infer<typeof Location>;
export type Report = z.infer<typeof Report>;

// The CSRF token lives in memory only; the session itself is an HttpOnly cookie.
let csrfToken = '';

async function request(path: string, body?: unknown, method = body ? 'POST' : 'GET', timeoutMs = 10_000): Promise<unknown> {
  if (PREVIEW) return previewData(path);
  const res = await fetch(`/api${path}`, { method, credentials: 'same-origin', signal: AbortSignal.timeout(timeoutMs),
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
  // Network first; if that fails, the last copy saved on this device, marked with its date.
  transit: async (): Promise<Transit> => {
    try {
      const data = Transit.parse(await request('/transit'));
      if (!PREVIEW) void write('transit', { ...data, savedAt: new Date().toISOString() });
      return data;
    } catch (e) {
      const saved = Transit.safeParse(await read('transit', null));
      if (saved.success) return saved.data;
      throw e;
    }
  },
  community: async () => z.object({ items: z.array(CommunityReport) }).parse(await request('/community/reports')).items,
  contribution: async () => Contribution.parse(await request('/community/me')),
  report: async (body: NewReport) => { await request('/community/reports', body); },
  vote: async (id: string, confirms: boolean) => { await request(`/community/reports/${id}/vote`, { confirms }); },
  moderate: async (id: string, status: string) => { await request(`/community/reports/${id}`, { status }, 'PATCH'); },
  saveRoute: async (id: string | null, body: RouteInput) => { await request(id ? `/manage/routes/${id}` : '/manage/routes', body, id ? 'PUT' : 'POST', 40_000); },
  auditLog: async () => z.object({ items: z.array(z.object({ id: z.string(), action: z.string(), target: z.string().nullable(), createdAt: z.string() })) }).parse(await request('/admin/audit-logs')).items,
  ask: async (messages: { role: 'user' | 'assistant'; content: string }[]) => z.object({ reply: z.string() }).parse(await request('/assistant', { messages }, 'POST', 90_000)).reply,
  forgotPassword: async (email: string) => z.object({ mailOn: z.boolean() }).parse(await request('/auth/forgot', { email })),
  resetPassword: async (token: string, password: string) => { await request('/auth/reset', { token, password }); csrfToken = ''; },
  verifyEmail: async (token: string) => { await request('/auth/verify', { token }); },
  resendVerification: async () => z.object({ mailOn: z.boolean() }).parse(await request('/auth/verify/send', {})),
  deleteAccount: async (password: string) => { await request('/auth/me', { password }, 'DELETE'); csrfToken = ''; },
  reports: async () => z.object({ items: z.array(Report) }).parse(await request('/reports/recent')).items,
  me: async () => session(await request('/auth/me')),
  login: async (body: { email: string; password: string }) => session(await request('/auth/login', body)),
  register: async (body: { email: string; password: string; displayName: string }) => session(await request('/auth/register', body)),
  logout: async () => { await request('/auth/logout', undefined, 'POST'); csrfToken = ''; },
};
