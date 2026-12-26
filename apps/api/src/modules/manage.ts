import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';

const route = z.object({
  color: z.string().trim().min(2).max(30),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  name: z.string().trim().min(3).max(80),
  status: z.enum(['UNVERIFIED', 'COMMUNITY_CONFIRMED', 'OFFICIALLY_VERIFIED']),
  places: z.array(z.string().trim().min(2).max(80)).min(2).max(60).refine((p) => new Set(p.map((x) => x.toLowerCase())).size === p.length),
}).strict();

/** Creates or replaces a route and its ordered places, and records who did it. */
async function save(routeId: string, data: z.infer<typeof route>, actorId: string) {
  await db.$transaction(async (tx) => {
    const locations: string[] = [];
    const stops: string[] = [];
    for (const name of data.places) {
      const location = (await tx.location.findFirst({ where: { name: { equals: name.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' }, isSample: false } }))
        ?? (await tx.location.create({ data: { name, kind: 'landmark', area: 'Angeles City' } }));
      const stop = (await tx.stop.findFirst({ where: { locationId: location.id } }))
        ?? (await tx.stop.create({ data: { name: location.name, locationId: location.id } }));
      locations.push(location.id);
      stops.push(stop.id);
    }
    const row = { name: data.name, colorName: data.color, colorHex: data.hex, status: data.status, modeCode: 'jeepney',
      originId: locations[0], destinationId: locations.at(-1)!, lastVerifiedAt: data.status === 'UNVERIFIED' ? null : new Date() };
    await tx.route.upsert({ where: { id: routeId }, update: row, create: { id: routeId, ...row } });
    await tx.routeStop.deleteMany({ where: { routeId } });
    await tx.routeStop.createMany({ data: stops.map((stopId, position) => ({ routeId, stopId, position })) });
    await tx.auditLog.create({ data: { actorId, action: 'route.save', target: routeId } });
  }, { timeout: 30_000 });
}

export function manageRouter() {
  const router = Router();
  const invalid = { error: 'Check the fields: at least two different places, and a color like #16A34A.' };
  router.post('/routes', async (req, res) => {
    const body = route.safeParse(req.body);
    if (!body.success) return void res.status(400).json(invalid);
    const routeId = randomUUID();
    await save(routeId, body.data, req.auth!.userId);
    res.status(201).json({ id: routeId });
  });
  router.put('/routes/:id', async (req, res) => {
    const routeId = z.string().uuid().safeParse(req.params.id);
    const body = route.safeParse(req.body);
    if (!routeId.success || !body.success) return void res.status(400).json(invalid);
    if (!(await db.route.findUnique({ where: { id: routeId.data } }))) return void res.status(404).json({ error: 'Route not found.' });
    await save(routeId.data, body.data, req.auth!.userId);
    res.status(204).end();
  });
  return router;
}
