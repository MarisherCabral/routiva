import express, { Router, type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { env } from './lib/env.js';
import { db } from './lib/db.js';
import { csrfProtection, loadSession, requireRole } from './middleware/auth.js';
import { authRouter } from './modules/auth.js';
import { publicRouter } from './modules/public.js';
import { communityRouter } from './modules/community.js';
import { assistantRouter } from './modules/assistant.js';
import { manageRouter } from './modules/manage.js';

// Express 4 does not forward rejected promises; wrap handlers so errors reach the error handler.
function catchAsync(router: Router) {
  for (const layer of router.stack) {
    for (const l of layer.route?.stack ?? []) {
      const fn = l.handle;
      l.handle = (req, res, next) => void Promise.resolve(fn(req, res, next)).catch(next);
    }
  }
  return router;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 200, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => void loadSession(req, res, next).catch(next));
  app.use('/api', csrfProtection);
  app.use('/api/auth', catchAsync(authRouter()));
  app.use('/api', catchAsync(publicRouter()));
  app.use('/api/assistant', catchAsync(assistantRouter()));
  app.use('/api/community', catchAsync(communityRouter()));
  app.use('/api/manage', requireRole('DATA_MANAGER', 'ADMIN'), catchAsync(manageRouter()));

  const admin = Router();
  admin.get('/audit-logs', async (_req, res) => {
    res.json({ items: await db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }) });
  });
  app.use('/api/admin', requireRole('ADMIN'), catchAsync(admin));

  app.use((_req, res) => void res.status(404).json({ error: 'Not found.' }));
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = typeof err?.status === 'number' && err.status < 500 ? err.status : 500;
    if (status === 500) console.error('Unhandled error:', err?.name, err?.code ?? '');
    res.status(status).json({ error: status === 500 ? 'Something went wrong.' : 'Bad request.' });
  };
  app.use(onError);
  return app;
}
