// Usage: npm run grant -- someone@example.com ADMIN
import { db } from '../src/lib/db.js';

const [email, role] = process.argv.slice(2);
const roles = ['CONTRIBUTOR', 'MODERATOR', 'DATA_MANAGER', 'ADMIN'] as const;
if (!email || !roles.includes(role as (typeof roles)[number])) throw new Error(`Usage: npm run grant -- <email> <${roles.join('|')}>`);
const user = await db.user.findUniqueOrThrow({ where: { email: email.toLowerCase() } });
const key = { userId: user.id, role: role as (typeof roles)[number] };
await db.userRole.upsert({ where: { userId_role: key }, update: {}, create: key });
await db.auditLog.create({ data: { action: `role.grant.${role}`, target: user.id } });
console.log(`${email} now has ${role}.`);
await db.$disconnect();
