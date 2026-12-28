// One-time links sent by email. Only a hash of each token is stored.
import { createHash, randomBytes } from 'node:crypto';
import { db } from './db.js';
import { env } from './env.js';
import { sendMail } from './mail.js';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const KINDS = {
  reset: { minutes: 30, subject: 'Reset your Routiva password', line: 'Open this link to choose a new password. It works once, for 30 minutes.' },
  verify: { minutes: 24 * 60, subject: 'Confirm your email for Routiva', line: 'Open this link to confirm your email. It works once, for 24 hours.' },
} as const;
export type Kind = keyof typeof KINDS;

export async function sendLink(user: { id: string; email: string }, kind: Kind) {
  // At most one of each kind per minute, so nobody can flood an inbox.
  const recent = await db.emailToken.count({ where: { userId: user.id, kind, createdAt: { gt: new Date(Date.now() - 60_000) } } });
  if (recent) return;
  const token = randomBytes(32).toString('base64url');
  await db.emailToken.deleteMany({ where: { userId: user.id, kind } });
  await db.emailToken.create({ data: { tokenHash: sha256(token), kind, userId: user.id, expiresAt: new Date(Date.now() + KINDS[kind].minutes * 60_000) } });
  // The token is after "#", which browsers do not send to servers, so it stays out of access logs.
  await sendMail(user.email, KINDS[kind].subject, `${KINDS[kind].line}\n\n${env.WEB_ORIGIN}/${kind}#token=${token}\n\nIf you did not ask for this, you can ignore it.`);
}

/** For requests that must not wait on, or fail with, the email service. */
export const sendLinkLater = (user: { id: string; email: string }, kind: Kind) =>
  void sendLink(user, kind).catch((e: Error) => console.error(e.message));

/** Uses up a token. Returns the user id, or null if it is unknown, expired or already used. */
export async function redeem(token: string, kind: Kind) {
  const where = { tokenHash: sha256(token), kind, expiresAt: { gt: new Date() } };
  const found = await db.emailToken.findFirst({ where });
  if (!found) return null;
  const { count } = await db.emailToken.deleteMany({ where });
  return count === 1 ? found.userId : null;
}
