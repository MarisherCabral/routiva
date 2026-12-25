# Deployment (not yet performed)

1. Database: managed PostgreSQL with PostGIS. Run `npm run db:migrate`. Do not seed.
2. API (Render or similar), root `apps/api`: build `npm install && npm run build`, start `npm start`.
   Set NODE_ENV=production, DATABASE_URL (TLS), WEB_ORIGIN, TRUST_PROXY (number of proxies in front, including Vercel's rewrite).
   Check that the compiled client is included, and verify the rate limiter sees real client addresses.
3. Web (Vercel or similar), root `apps/web`: build `npm run build`, output `dist`.
   Put the API host in `vercel.json`. The rewrite keeps the API same-origin so session cookies work.
