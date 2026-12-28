import { execSync } from 'node:child_process';
import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { createApp } from '../src/app.js';
import { db } from '../src/lib/db.js';
import { env } from '../src/lib/env.js';

const app = createApp();
const origin = env.WEB_ORIGIN;
const user = { email: 'test@example.com', displayName: 'Test Rider', password: 'long-enough-password' };

beforeAll(async () => {
  await db.auditLog.deleteMany();
  await db.route.deleteMany({ where: { colorName: { not: null } } }); // the importer keeps existing routes, so start clean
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

describe('community reports and route editing', () => {
  const join = async (name: string) => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').set('Origin', origin).send({ email: `${name}@example.com`, displayName: name, password: 'long-enough-password' }).expect(201);
    const send = (method: 'post' | 'put' | 'patch', url: string, body: object) => agent[method](url).set('Origin', origin).set('X-CSRF-Token', res.body.csrfToken).send(body);
    return { agent, send };
  };
  const report = { category: 'ROAD_CLOSURE', placeLabel: 'Test Street', description: 'Closed for testing only.' };

  it('needs three other people to confirm, blocks self-votes and duplicates', async () => {
    await db.communityReport.deleteMany({ where: { isSample: false } });
    await request(app).post('/api/community/reports').set('Origin', origin).send(report).expect(401);
    const [author, a, b, c] = [await join('author'), await join('aa'), await join('bb'), await join('cc')];
    const { body } = await author.send('post', '/api/community/reports', report).expect(201);
    await a.send('post', '/api/community/reports', { ...report, placeLabel: 'test street' }).expect(409);
    await author.send('post', `/api/community/reports/${body.id}/vote`, { confirms: true }).expect(403);
    const status = async () => (await db.communityReport.findUniqueOrThrow({ where: { id: body.id } })).status;
    for (const u of [a, a, b]) await u.send('post', `/api/community/reports/${body.id}/vote`, { confirms: true }).expect(204);
    expect(await status()).toBe('PENDING'); // one person voting twice counts once
    await c.send('post', `/api/community/reports/${body.id}/vote`, { confirms: true }).expect(204);
    expect(await status()).toBe('COMMUNITY_CONFIRMED');
    await a.send('patch', `/api/community/reports/${body.id}`, { status: 'OFFICIALLY_VERIFIED' }).expect(403);
  });

  it('lets only data managers edit routes, and re-import keeps the edit', async () => {
    const editor = await join('editor');
    const route = (await request(app).get('/api/transit')).body.routes[0];
    const change = { color: route.color, hex: route.hex, name: 'Corrected name', status: 'COMMUNITY_CONFIRMED', places: ['Main Gate', 'Friendship Highway'] };
    await editor.send('put', `/api/manage/routes/${route.id}`, change).expect(403);
    const user = await db.user.findUniqueOrThrow({ where: { email: 'editor@example.com' } });
    await db.userRole.create({ data: { userId: user.id, role: 'DATA_MANAGER' } });
    await editor.send('put', `/api/manage/routes/${route.id}`, change).expect(204);
    execSync('npx tsx prisma/import-angeles.ts');
    const after = (await request(app).get('/api/transit')).body.routes.find((r: { id: string }) => r.id === route.id);
    expect(after).toMatchObject({ name: 'Corrected name', places: change.places, status: 'COMMUNITY_CONFIRMED' });
    expect(await db.auditLog.count({ where: { action: 'route.save', target: route.id } })).toBe(1);
  });
});

describe('assistant', () => {
  it('answers through backend tools only, and needs sign-in and a key', async () => {
    const agent = request.agent(app);
    const { body } = await agent.post('/api/auth/register').set('Origin', origin).send({ email: 'ai@example.com', displayName: 'Ai Tester', password: 'long-enough-password' });
    const ask = () => agent.post('/api/assistant').set('Origin', origin).set('X-CSRF-Token', body.csrfToken).send({ messages: [{ role: 'user', content: 'Trike 6 km?' }] });
    await request(app).post('/api/assistant').set('Origin', origin).send({}).expect(401);
    await ask().expect(503);
    env.ANTHROPIC_API_KEY = 'test-key';
    const replies = [
      { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'calculate_fare', input: { vehicle: 'tricycle', km: 6 } }] },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'About ₱125.' }] },
    ];
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => { sent.push(String(init?.body)); return new Response(JSON.stringify(replies.shift())); }));
    expect((await ask().expect(200)).body.reply).toBe('About ₱125.');
    expect(JSON.parse(sent[1]).messages.at(-1).content[0].content).toContain('"pesos":125');
    vi.unstubAllGlobals();
    env.ANTHROPIC_API_KEY = undefined;
  });
});

describe('account rights and badges', () => {
  it('awards nothing for unconfirmed reports, and deletes the account only with the password', async () => {
    const agent = request.agent(app);
    const account = { email: 'leaving@example.com', displayName: 'Leaving', password: 'long-enough-password' };
    const { body } = await agent.post('/api/auth/register').set('Origin', origin).send(account).expect(201);
    const send = (method: 'post' | 'delete', url: string, data: object) => agent[method](url).set('Origin', origin).set('X-CSRF-Token', body.csrfToken).send(data);
    await send('post', '/api/community/reports', { category: 'FLOODING', placeLabel: 'Badge Street', description: 'Only for the badge test.' }).expect(201);
    expect((await agent.get('/api/community/me')).body).toMatchObject({ submitted: 1, accepted: 0, points: 0, badges: [] });
    await send('delete', '/api/auth/me', { password: 'wrong' }).expect(403);
    await send('delete', '/api/auth/me', { password: account.password }).expect(204);
    expect(await db.user.findUnique({ where: { email: account.email } })).toBeNull();
    expect((await db.communityReport.findFirstOrThrow({ where: { placeLabel: 'Badge Street' } })).authorId).toBeNull();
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
    expect(await db.session.count({ where: { user: { email: user.email } } })).toBe(0);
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

describe('email links', () => {
  const fresh = createApp(); // its own rate limiters, untouched by the tests above
  const agent = () => request.agent(fresh);
  const person = { email: 'link@example.com', displayName: 'Link Tester', password: 'first-long-password' };
  // With no email service the message is printed, which is where the test reads the link.
  const nextToken = async (act: () => Promise<unknown>, kind: 'reset' | 'verify') => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await act();
    await vi.waitFor(() => expect(log.mock.calls.join('')).toContain(`/${kind}#token=`));
    const token = log.mock.calls.join('').match(/#token=([\w-]+)/)![1];
    log.mockRestore();
    return token;
  };
  const send = (path: string, body: object) => request(fresh).post(`/api/auth/${path}`).set('Origin', origin).send(body);

  it('confirms an email once', async () => {
    const a = agent();
    const token = await nextToken(() => a.post('/api/auth/register').set('Origin', origin).send(person).expect(201), 'verify');
    expect((await a.get('/api/auth/me')).body.user.emailVerified).toBe(false);
    expect((await db.emailToken.findMany()).map((t) => t.tokenHash)).not.toContain(token);
    await send('verify', { token }).expect(204);
    await send('verify', { token }).expect(400);
    expect((await a.get('/api/auth/me')).body.user.emailVerified).toBe(true);
  });

  it('resets a password, signs out old sessions and hides whether an account exists', async () => {
    const a = agent();
    await a.post('/api/auth/login').set('Origin', origin).send({ email: person.email, password: person.password }).expect(200);
    const unknown = await send('forgot', { email: 'nobody@example.com' }).expect(202);
    let known: request.Response | undefined;
    const token = await nextToken(async () => { known = await send('forgot', { email: person.email }).expect(202); }, 'reset');
    expect(known!.body).toEqual(unknown.body);
    await send('reset', { token, password: 'short' }).expect(400);
    await send('reset', { token, password: 'second-long-password' }).expect(204);
    await send('reset', { token, password: 'third-long-password' }).expect(400);
    expect((await a.get('/api/auth/me')).body.user).toBeNull();
    await send('login', { email: person.email, password: person.password }).expect(401);
    await send('login', { email: person.email, password: 'second-long-password' }).expect(200);
  });

  it('refuses an expired link', async () => {
    const token = await nextToken(() => send('forgot', { email: person.email }), 'reset');
    await db.emailToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await send('reset', { token, password: 'fourth-long-password' }).expect(400);
  });

  it('asks for a confirmed email before posting once real email is on', async () => {
    const a = agent();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { body } = await a.post('/api/auth/register').set('Origin', origin).send({ ...person, email: 'new@example.com' }).expect(201);
    env.RESEND_API_KEY = 'test'; env.MAIL_FROM = 'test@example.com';
    const res = await a.post('/api/community/reports').set('Origin', origin).set('X-CSRF-Token', body.csrfToken)
      .send({ category: 'FLOODING', placeLabel: 'Test corner', description: 'Water over the road here.' });
    env.RESEND_API_KEY = env.MAIL_FROM = undefined;
    expect(res.status).toBe(403);
    vi.restoreAllMocks();
  });
});
