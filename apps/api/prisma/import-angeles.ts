// Loads the sourced Angeles City dataset. Everything is UNVERIFIED until checked on the ground. Safe to re-run.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { db } from '../src/lib/db.js';

const data = JSON.parse(readFileSync(new URL('../data/angeles.json', import.meta.url), 'utf8'));
const uid = (key: string) => {
  const h = createHash('sha256').update(`angeles:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

await db.$transaction(async (tx) => {
  await tx.transportMode.upsert({ where: { code: 'jeepney' }, update: {}, create: { code: 'jeepney', label: 'Jeepney' } });
  for (const s of data.sources) {
    const row = { title: s.title, url: s.url, official: s.official ?? false };
    await tx.fareSource.upsert({ where: { id: uid(s.id) }, update: row, create: { id: uid(s.id), ...row } });
  }
  for (const t of data.tariffs) {
    const { id: code, sourceId, effectiveFrom, posted, ...rest } = t;
    const row = { ...rest, posted: posted ?? undefined, code, sourceId: uid(sourceId), effectiveFrom: new Date(effectiveFrom) };
    await tx.fareTariff.upsert({ where: { code_effectiveFrom: { code, effectiveFrom: row.effectiveFrom } }, update: row, create: row });
  }
  for (const z of data.zones) {
    const row = { colorName: z.color, colorHex: z.hex, barangays: z.barangays, sourceId: uid(z.sourceId) };
    await tx.serviceZone.upsert({ where: { code: z.code }, update: row, create: { code: z.code, ...row } });
  }
  for (const r of data.routes) {
    // Existing routes are left alone so that corrections made in the app are never overwritten.
    if (await tx.route.findUnique({ where: { id: uid(`route:${r.id}`) } })) continue;
    for (const name of r.places as string[]) {
      await tx.location.upsert({ where: { id: uid(name) }, update: {}, create: { id: uid(name), name, kind: 'landmark', area: data.city } });
      await tx.stop.upsert({ where: { id: uid(`stop:${name}`) }, update: {}, create: { id: uid(`stop:${name}`), name, locationId: uid(name) } });
    }
    const row = { name: r.name, originId: uid(r.places[0]), destinationId: uid(r.places.at(-1)), modeCode: 'jeepney',
      colorName: r.color, colorHex: r.hex, sourceId: uid(r.sourceId) };
    await tx.route.create({ data: { id: uid(`route:${r.id}`), ...row, status: r.status } });
    await tx.routeStop.createMany({ data: (r.places as string[]).map((n, position) => ({ routeId: uid(`route:${r.id}`), stopId: uid(`stop:${n}`), position })) });
  }
}, { timeout: 60_000 });
console.log(`Imported ${data.routes.length} routes, ${data.zones.length} tricycle zones, ${data.tariffs.length} tariffs.`);
await db.$disconnect();
