import { createApp } from './app.js';
import { env } from './lib/env.js';
import { db } from './lib/db.js';

const server = createApp().listen(env.PORT, () => console.log(`Routiva API on :${env.PORT}`));
server.requestTimeout = 15_000;
const sweep = setInterval(() => void db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {}), 3_600_000);
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => { clearInterval(sweep); server.close(() => void db.$disconnect()); });
}
