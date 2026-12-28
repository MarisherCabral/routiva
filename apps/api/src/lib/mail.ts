import { env } from './env.js';

/** Real email is sent only when a Resend key and a sender address are set in .env. */
export const mailOn = () => !!(env.RESEND_API_KEY && env.MAIL_FROM);

export async function sendMail(to: string, subject: string, text: string) {
  if (!mailOn()) {
    // Without a service, the message is printed for local testing. Never in production: the links sign people in.
    if (env.NODE_ENV === 'production') console.error('Email is not set up; a message was not sent.');
    else console.log(`\n--- Email to ${to} ---\n${subject}\n\n${text}\n---\n`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text }) });
  if (!res.ok) throw new Error(`Email service error: ${res.status}`);
}
