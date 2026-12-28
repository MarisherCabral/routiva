import { Router, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import type { ReportCategory, ReportStatus } from '@prisma/client';
import { db } from '../lib/db.js';
import { mailOn } from '../lib/mail.js';
import { requireRole } from '../middleware/auth.js';

// How long a report stays visible before it expires, in hours.
const TTL_HOURS: Record<ReportCategory, number> = { FLOODING: 12, HEAVY_TRAFFIC: 3, ROAD_CLOSURE: 72, DIVERSION: 72,
  TERMINAL_CHANGE: 720, AVAILABILITY: 12, WRONG_ROUTE_INFO: 720, FARE_DISCREPANCY: 720 };
const CONFIRMATIONS_NEEDED = 3;

const newReport = z.object({
  category: z.enum(Object.keys(TTL_HOURS) as [ReportCategory, ...ReportCategory[]]),
  placeLabel: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(500),
}).strict();
const id = z.string().uuid();

export function communityRouter() {
  const router = Router();
  const limiter = rateLimit({ windowMs: 3_600_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
    keyGenerator: (req) => req.auth!.userId, message: { error: 'Report limit reached. Try again in an hour.' } });
  const signedIn = requireRole('COMMUTER', 'CONTRIBUTOR', 'MODERATOR', 'DATA_MANAGER', 'ADMIN');

  // Once real email works, only confirmed addresses can post or vote, so one person cannot easily pose as several.
  const confirmed: RequestHandler = (req, res, next) => {
    if (mailOn() && !req.auth!.emailVerified) return void res.status(403).json({ error: 'Confirm your email first. Use the link we sent you.' });
    next();
  };

  router.get('/reports', async (req, res) => {
    const rows = await db.communityReport.findMany({
      where: { deletedAt: null, expiresAt: { gt: new Date() }, status: { notIn: ['EXPIRED'] } },
      include: { verifications: true }, orderBy: { createdAt: 'desc' }, take: 50,
    });
    const me = req.auth?.userId;
    res.json({ items: rows.map((r) => ({ id: r.id, category: r.category, description: r.description, placeLabel: r.placeLabel,
      status: r.status, createdAt: r.createdAt.toISOString(), isSample: r.isSample,
      confirms: r.verifications.filter((v) => v.confirms).length, disputes: r.verifications.filter((v) => !v.confirms).length,
      mine: !!me && r.authorId === me, myVote: r.verifications.find((v) => v.userId === me)?.confirms ?? null })) });
  });

  // Points only for reports that others confirmed or a moderator verified, never for volume.
  router.get('/me', signedIn, async (req, res) => {
    const mine = await db.communityReport.findMany({ where: { authorId: req.auth!.userId }, select: { status: true } });
    const accepted = mine.filter((r) => ['COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED', 'RESOLVED'].includes(r.status)).length;
    const badges = ([[1, 'Community Helper'], [5, 'Local Guide'], [15, 'Verified Contributor'], [40, 'Transit Expert']] as const)
      .filter(([need]) => accepted >= need).map(([, title]) => title);
    res.json({ submitted: mine.length, accepted, points: accepted * 10, badges });
  });

  router.post('/reports', signedIn, confirmed, limiter, async (req, res) => {
    const body = newReport.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'Add a place (3 characters or more) and a description (10 or more).' });
    const { category, placeLabel } = body.data;
    const duplicate = await db.communityReport.findFirst({ where: { category, deletedAt: null, expiresAt: { gt: new Date() },
      status: { notIn: ['RESOLVED', 'EXPIRED'] }, placeLabel: { equals: placeLabel.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } } });
    if (duplicate) return void res.status(409).json({ error: 'This is already reported. Confirm the existing report instead.' });
    const report = await db.communityReport.create({ data: { ...body.data, authorId: req.auth!.userId,
      expiresAt: new Date(Date.now() + TTL_HOURS[category] * 3_600_000), history: { create: { status: 'PENDING' } } } });
    res.status(201).json({ id: report.id });
  });

  router.post('/reports/:id/vote', signedIn, confirmed, async (req, res) => {
    const reportId = id.safeParse(req.params.id);
    const body = z.object({ confirms: z.boolean() }).strict().safeParse(req.body);
    if (!reportId.success || !body.success) return void res.status(400).json({ error: 'Bad request.' });
    const report = await db.communityReport.findFirst({ where: { id: reportId.data, deletedAt: null, expiresAt: { gt: new Date() } } });
    if (!report) return void res.status(404).json({ error: 'That report is no longer available.' });
    if (report.authorId === req.auth!.userId) return void res.status(403).json({ error: 'You cannot confirm your own report.' });
    const key = { reportId: report.id, userId: req.auth!.userId };
    await db.$transaction(async (tx) => {
      await tx.reportVerification.upsert({ where: { reportId_userId: key }, update: body.data, create: { ...key, ...body.data } });
      // Votes never override a moderator's decision, and never make anything "officially verified".
      if (!['PENDING', 'COMMUNITY_CONFIRMED', 'DISPUTED'].includes(report.status)) return;
      const moderated = await tx.auditLog.count({ where: { action: 'report.status', target: report.id } });
      if (moderated) return;
      const votes = await tx.reportVerification.findMany({ where: { reportId: report.id } });
      const yes = votes.filter((v) => v.confirms).length, no = votes.length - yes;
      const status: ReportStatus = no >= CONFIRMATIONS_NEEDED && no >= yes ? 'DISPUTED' : yes >= CONFIRMATIONS_NEEDED && yes > no ? 'COMMUNITY_CONFIRMED' : 'PENDING';
      if (status !== report.status) await tx.communityReport.update({ where: { id: report.id }, data: { status, history: { create: { status } } } });
    });
    res.status(204).end();
  });

  router.patch('/reports/:id', requireRole('MODERATOR', 'ADMIN'), async (req, res) => {
    const reportId = id.safeParse(req.params.id);
    const body = z.object({ status: z.enum(['UNDER_REVIEW', 'OFFICIALLY_VERIFIED', 'DISPUTED', 'RESOLVED', 'EXPIRED']) }).strict().safeParse(req.body);
    if (!reportId.success || !body.success) return void res.status(400).json({ error: 'Bad request.' });
    const { status } = body.data;
    const found = await db.communityReport.findUnique({ where: { id: reportId.data } });
    if (!found) return void res.status(404).json({ error: 'Report not found.' });
    await db.$transaction([
      db.communityReport.update({ where: { id: found.id }, data: { status, history: { create: { status } } } }),
      db.auditLog.create({ data: { actorId: req.auth!.userId, action: 'report.status', target: found.id } }),
    ]);
    res.status(204).end();
  });
  return router;
}
