import { Router } from 'express';
import argon2 from 'argon2';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { redeem, sendLink, sendLinkLater } from '../lib/emailTokens.js';
import { mailOn } from '../lib/mail.js';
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

  const mailLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' } });
  const expired = { error: 'This link has expired or was already used. Ask for a new one.' };
  const token = z.string().min(20).max(100);

  // Same answer whether or not the account exists, and the email is sent after replying.
  router.post('/forgot', mailLimiter, async (req, res) => {
    const body = z.object({ email }).strict().safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'Enter a valid email address.' });
    res.status(202).json({ mailOn: mailOn() });
    const user = await db.user.findUnique({ where: { email: body.data.email } });
    if (user && !user.deletedAt) sendLinkLater(user, 'reset');
  });

  router.post('/reset', mailLimiter, async (req, res) => {
    const body = z.object({ token, password: registerSchema.shape.password }).strict().safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'Use a password of 10 characters or more.' });
    const passwordHash = await argon2.hash(body.data.password, ARGON);
    const userId = await redeem(body.data.token, 'reset');
    if (!userId) return void res.status(400).json(expired);
    // Sign out everywhere. Opening the link also proves the inbox is theirs.
    await db.$transaction([
      db.user.update({ where: { id: userId }, data: { passwordHash, emailVerified: new Date() } }),
      db.session.deleteMany({ where: { userId } }),
      db.emailToken.deleteMany({ where: { userId } }),
    ]);
    await endSession(req, res);
    res.status(204).end();
  });

  router.post('/verify', mailLimiter, async (req, res) => {
    const body = z.object({ token }).strict().safeParse(req.body);
    const userId = body.success ? await redeem(body.data.token, 'verify') : null;
    if (!userId) return void res.status(400).json(expired);
    await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
    res.status(204).end();
  });

  router.post('/verify/send', mailLimiter, async (req, res) => {
    if (!req.auth) return void res.status(401).json({ error: 'Sign in to continue.' });
    if (!req.auth.emailVerified) await sendLink({ id: req.auth.userId, email: req.auth.email }, 'verify');
    res.status(202).json({ mailOn: mailOn() });
  });

  router.post('/register', limiter, async (req, res) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'Check your name, email and password (10 characters or more).' });
    const { email, displayName, password } = body.data;
    const passwordHash = await argon2.hash(password, ARGON);
    try {
      const user = await db.user.create({ data: { email, displayName, passwordHash, roles: { create: { role: 'COMMUTER' } } } });
      const csrfToken = await startSession(req, res, user.id);
      sendLinkLater(user, 'verify');
      res.status(201).json({ user: { displayName, email, roles: ['COMMUTER'], emailVerified: false }, csrfToken });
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
    res.json({ user: { displayName: user.displayName, email: user.email, roles: user.roles.map((r) => r.role), emailVerified: !!user.emailVerified }, csrfToken });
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
    const { displayName, email, roles, emailVerified, csrfToken } = req.auth;
    res.json({ user: { displayName, email, roles, emailVerified }, csrfToken });
  });
  return router;
}
