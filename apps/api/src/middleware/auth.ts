import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { RoleName } from '@prisma/client';
import { db } from '../lib/db.js';
import { env } from '../lib/env.js';

export const COOKIE = env.NODE_ENV === 'production' ? '__Host-routiva_session' : 'routiva_session';
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: env.NODE_ENV === 'production', path: '/' };
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

export interface Auth { userId: string; displayName: string; email: string; roles: RoleName[]; emailVerified: boolean; csrfToken: string; tokenHash: string }
declare global { namespace Express { interface Request { auth?: Auth } } }

/** Issues a fresh session (rotating any presented one). Only a hash of the token is stored. */
export async function startSession(req: Request, res: Response, userId: string) {
  await endSession(req);
  const token = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3_600_000);
  await db.session.create({ data: { tokenHash: sha256(token), csrfToken, userId, expiresAt } });
  res.cookie(COOKIE, token, { ...cookieOptions, expires: expiresAt });
  return csrfToken;
}

export async function endSession(req: Request, res?: Response) {
  const token = req.cookies?.[COOKIE];
  if (typeof token === 'string') await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  res?.clearCookie(COOKIE, cookieOptions);
}

export async function loadSession(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (typeof token !== 'string') return next();
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: { include: { roles: true } } } });
  if (s && s.expiresAt > new Date() && !s.user.deletedAt) {
    req.auth = { userId: s.userId, displayName: s.user.displayName, email: s.user.email,
      roles: s.user.roles.map((r) => r.role), emailVerified: !!s.user.emailVerified, csrfToken: s.csrfToken, tokenHash: s.tokenHash };
  }
  next();
}

/** Unsafe methods must come from the web origin; signed-in requests also need the CSRF token. */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const forbidden = () => res.status(403).json({ error: 'Request blocked. Refresh the page and try again.' });
  if (req.get('origin') !== env.WEB_ORIGIN) return void forbidden();
  // These either start a session or carry their own secret, and may be opened before the page knows the CSRF token.
  const exempt = ['/auth/login', '/auth/register', '/auth/forgot', '/auth/reset', '/auth/verify'];
  if (req.auth && !exempt.includes(req.path)) {
    const sent = Buffer.from(req.get('x-csrf-token') ?? '');
    const want = Buffer.from(req.auth.csrfToken);
    if (sent.length !== want.length || !timingSafeEqual(sent, want)) return void forbidden();
  }
  next();
}

export function requireRole(...allowed: RoleName[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) return void res.status(401).json({ error: 'Sign in to continue.' });
    if (!req.auth.roles.some((r) => allowed.includes(r))) return void res.status(403).json({ error: 'You do not have access to this.' });
    next();
  };
}
