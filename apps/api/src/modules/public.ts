import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';

/** Current routes, fares and zones, shaped for clients and for the assistant's tools. */
export async function transitData() {
  const now = new Date();
  const [routes, tariffs, zones, sources] = await Promise.all([
    db.route.findMany({ where: { deletedAt: null, colorName: { not: null } }, orderBy: { name: 'asc' },
      include: { stops: { orderBy: { position: 'asc' }, include: { stop: true } } } }),
    db.fareTariff.findMany({ where: { effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] },
      orderBy: { effectiveFrom: 'desc' } }),
    db.serviceZone.findMany({ orderBy: { colorName: 'asc' } }),
    db.fareSource.findMany(),
  ]);
  return {
    sources: sources.map(({ id, title, url, official }) => ({ id, title, url, official })),
    routes: routes.map((r) => ({ id: r.id, name: r.name, color: r.colorName!, hex: r.colorHex ?? "#6B7280", status: r.status,
      sourceId: r.sourceId, places: r.stops.map((s) => s.stop.name) })),
    tariffs: tariffs.filter((t, i) => tariffs.findIndex((o) => o.code === t.code) === i)
      .map(({ code, effectiveFrom, effectiveTo: _, id: __, ...t }) => ({ ...t, posted: t.posted as number[][] | null, id: code, effectiveFrom: effectiveFrom.toISOString().slice(0, 10) })),
    zones: zones.map((z) => ({ code: z.code, color: z.colorName, hex: z.colorHex, barangays: z.barangays, sourceId: z.sourceId })),
  };
}

export function publicRouter() {
  const router = Router();

  router.get('/health', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ ok: true });
  });

  router.get('/locations', async (req, res) => {
    const q = z.string().trim().min(2).max(80).safeParse(req.query.q);
    if (!q.success) return void res.json({ items: [] });
    const items = await db.location.findMany({
      where: { name: { contains: q.data.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } },
      select: { id: true, name: true, kind: true, area: true, isSample: true }, orderBy: { name: 'asc' }, take: 8,
    });
    res.json({ items });
  });

  router.get('/transit', async (_req, res) => void res.json(await transitData()));

  router.get('/reports/recent', async (_req, res) => {
    const items = await db.communityReport.findMany({
      where: { deletedAt: null, expiresAt: { gt: new Date() }, status: { in: ['COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED'] } },
      // Author and exact coordinates are deliberately not selected.
      select: { id: true, category: true, description: true, placeLabel: true, status: true, createdAt: true, isSample: true },
      orderBy: { createdAt: 'desc' }, take: 5,
    });
    res.json({ items });
  });
  return router;
}
