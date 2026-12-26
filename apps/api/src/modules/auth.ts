import { Router } from 'express';
import argon2 from 'argon2';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { endSession, startSession } from '../middleware/auth.js';

const ARGON = { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;
// Verified against when the email is unknown, so response time does not reveal accounts.
const dummyHash = argon2.hash('routiva-timing-equaliser', ARGON);

const email = z.string().trim().toLowerCase().email().max(254);
export const registerSchema = z.object({ email, displayName: z.string().trim().min(2).max(60), password: z.string().min(10).max(128) }).strict();
export const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();

export function authRouter() {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
    skipSuccessfulRequests: true, message: { error: 'Too many attempts. Try again in 15 minutes.' } });

  router.post('/register', limiter, async (req, res) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'Check your name, email and password (10 characters or more).' });
    const { email, displayName, password } = body.data;
    const passwordHash = await argon2.hash(password, ARGON);
    try {
      const user = await db.user.create({ data: { email, displayName, passwordHash, roles: { create: { role: 'COMMUTER' } } } });
      const csrfToken = await startSession(req, res, user.id);
      res.status(201).json({ user: { displayName, email, roles: ['COMMUTER'] }, csrfToken });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') return void res.status(409).json({ error: 'We could not create an account with those details.' });
      throw e;
    }
  });

  router.post('/login', limiter, async (req, res) => {
    const body = loginSchema.safeParse(req.body);
    const fail = () => res.status(401).json({ error: 'Email or password is incorrect.' });
    if (!body.success) return void fail();
    const user = await db.user.findUnique({ where: { email: body.data.email }, include: { roles: true } });
    const ok = await argon2.verify(user?.passwordHash ?? (await dummyHash), body.data.password);
    if (!user || user.deletedAt || !ok) return void fail();
    const csrfToken = await startSession(req, res, user.id);
    res.json({ user: { displayName: user.displayName, email: user.email, roles: user.roles.map((r) => r.role) }, csrfToken });
  });

  router.post('/logout', async (req, res) => {
    await endSession(req, res);
    res.status(204).end();
  });

  // Personal data is removed; the person's reports stay, with no author.
  router.delete('/me', limiter, async (req, res) => {
    if (!req.auth) return void res.status(401).json({ error: 'Sign in to continue.' });
    const body = z.object({ password: z.string().max(128) }).strict().safeParse(req.body);
    const user = await db.user.findUniqueOrThrow({ where: { id: req.auth.userId } });
    if (!body.success || !(await argon2.verify(user.passwordHash, body.data.password)))
      return void res.status(403).json({ error: 'That password is not correct.' });
    await endSession(req, res);
    await db.user.delete({ where: { id: user.id } });
    res.status(204).end();
  });

  router.get('/me', (req, res) => {
    if (!req.auth) return void res.json({ user: null });
    const { displayName, email, roles, csrfToken } = req.auth;
    res.json({ user: { displayName, email, roles }, csrfToken });
  });
  return router;
}
