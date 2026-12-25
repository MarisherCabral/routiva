// DEVELOPMENT SAMPLE DATA ONLY. Every place, route, fare and report here is fictional.
import { db } from '../src/lib/db.js';
import { env } from '../src/lib/env.js';

if (env.NODE_ENV === 'production') throw new Error('Refusing to seed sample data in production.');

for (const name of ['COMMUTER', 'CONTRIBUTOR', 'MODERATOR', 'DATA_MANAGER', 'ADMIN'] as const)
  await db.role.upsert({ where: { name }, update: {}, create: { name } });
for (const [code, label] of [['jeepney', 'Jeepney'], ['tricycle', 'Tricycle'], ['uv', 'UV Express'], ['bus', 'Bus'], ['walk', 'Walking']])
  await db.transportMode.upsert({ where: { code }, update: {}, create: { code, label } });

const ids = { terminal: '00000000-0000-4000-8000-000000000001', uni: '00000000-0000-4000-8000-000000000002', market: '00000000-0000-4000-8000-000000000003' };
const places = [[ids.terminal, 'Sample Central Terminal', 'terminal'], [ids.uni, 'Sample University', 'landmark'], [ids.market, 'Sample Public Market', 'landmark']];
// Coordinates sit at 0,0 (open sea) on purpose so sample data can never pass as a real place.
for (const [id, name, kind] of places)
  await db.$executeRaw`INSERT INTO "Location" (id, name, kind, area, geom, "isSample")
    VALUES (${id}::uuid, ${name}, ${kind}, 'Sample City', ST_SetSRID(ST_MakePoint(0, 0), 4326)::geography, true) ON CONFLICT (id) DO NOTHING`;

const routeId = '00000000-0000-4000-8000-000000000010';
await db.route.upsert({ where: { id: routeId }, update: {}, create: { id: routeId, name: 'Sample route A', originId: ids.terminal,
  destinationId: ids.uni, modeCode: 'jeepney', durationMinutes: 20, status: 'SAMPLE' } });
const sourceId = '00000000-0000-4000-8000-000000000020';
await db.fareSource.upsert({ where: { id: sourceId }, update: {}, create: { id: sourceId, title: 'Fictional development fare' } });
await db.fareRule.upsert({ where: { id: '00000000-0000-4000-8000-000000000030' }, update: {}, create: {
  id: '00000000-0000-4000-8000-000000000030', routeId, sourceId, amountCentavos: 1000, effectiveFrom: new Date('2026-01-01') } });
await db.communityReport.upsert({ where: { id: '00000000-0000-4000-8000-000000000040' }, update: {}, create: {
  id: '00000000-0000-4000-8000-000000000040', category: 'FLOODING', description: 'Fictional report for development.',
  placeLabel: 'Sample Public Market', status: 'COMMUNITY_CONFIRMED', isSample: true, expiresAt: new Date(Date.now() + 7 * 86_400_000) } });
console.log('Sample data seeded.');
await db.$disconnect();
