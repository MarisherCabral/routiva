import { execSync } from 'node:child_process';
import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import { createApp } from '../src/app.js';
import { db } from '../src/lib/db.js';
import { env } from '../src/lib/env.js';

const app = createApp();
const origin = env.WEB_ORIGIN;
const user = { email: 'test@example.com', displayName: 'Test Rider', password: 'long-enough-password' };

beforeAll(async () => {
  execSync('npx tsx prisma/seed.ts');
  execSync('npx tsx prisma/import-angeles.ts');
  execSync('npx tsx prisma/import-angeles.ts'); // re-running must be safe
  await db.user.deleteMany();
});
afterAll(() => db.$disconnect());

describe('schema', () => {
  it('every model is readable, so the migration matches the Prisma schema', async () => {
    for (const { name } of Prisma.dmmf.datamodel.models) {
      const key = (name[0].toLowerCase() + name.slice(1)) as 'user';
      await expect(db[key].findMany({ take: 1 })).resolves.toBeDefined();
    }
  });
});

describe('public data', () => {
  it('searches locations and flags sample data', async () => {
    const res = await request(app).get('/api/locations?q=sample%20univ');
    expect(res.body.items[0]).toMatchObject({ name: 'Sample University', isSample: true });
  });
  it('treats wildcards and SQL text as plain input', async () => {
    for (const q of ['%%', "' OR 1=1 --"]) expect((await request(app).get('/api/locations').query({ q })).body.items).toEqual([]);
  });
  it('returns no private report fields', async () => {
    const report = (await request(app).get('/api/reports/recent')).body.items[0];
    expect(report).not.toHaveProperty('authorId');
  });
});

describe('Angeles City data', () => {
  it('serves sourced, unverified routes and current tariffs', async () => {
    const { body } = await request(app).get('/api/transit').expect(200);
    expect(body.routes).toHaveLength(11);
    expect(body.routes.every((r: { status: string; sourceId: string }) => r.status === 'UNVERIFIED' && r.sourceId)).toBe(true);
    expect(body.tariffs.find((t: { id: string }) => t.id === 'jeepney')).toMatchObject({ baseCentavos: 1400, perKmCentavos: 200 });
    expect(body.zones).toHaveLength(5);
  });
});

describe('authentication and authorization', () => {
  const agent = request.agent(app);
  let csrf = '';

  it('rejects requests from another origin', async () => {
    await request(app).post('/api/auth/register').set('Origin', 'https://evil.example').send(user).expect(403);
  });
  it('rejects extra fields such as a self-assigned role', async () => {
    await request(app).post('/api/auth/register').set('Origin', origin).send({ ...user, roles: ['ADMIN'] }).expect(400);
  });
  it('registers with an HttpOnly cookie, hashed password and no secrets in the response', async () => {
    const res = await agent.post('/api/auth/register').set('Origin', origin).send(user).expect(201);
    csrf = res.body.csrfToken;
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/);
    expect(JSON.stringify(res.body)).not.toContain('argon2');
    expect((await db.user.findUniqueOrThrow({ where: { email: user.email } })).passwordHash).toMatch(/^\$argon2id\$/);
  });
  it('blocks a commuter from admin endpoints, and guests too', async () => {
    await agent.get('/api/admin/audit-logs').expect(403);
    await request(app).get('/api/admin/audit-logs').expect(401);
  });
  it('requires the CSRF token to change state, then revokes the session', async () => {
    await agent.post('/api/auth/logout').set('Origin', origin).expect(403);
    await agent.post('/api/auth/logout').set('Origin', origin).set('X-CSRF-Token', csrf).expect(204);
    expect((await agent.get('/api/auth/me')).body.user).toBeNull();
    expect(await db.session.count()).toBe(0);
  });
  it('gives one generic error and then rate limits guessing', async () => {
    const attempt = (email: string) => request(app).post('/api/auth/login').set('Origin', origin).send({ email, password: 'wrong' });
    const a = await attempt(user.email);
    const b = await attempt('nobody@example.com');
    expect(a.body).toEqual(b.body);
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await attempt(user.email)).status;
    expect(last).toBe(429);
  });
});
