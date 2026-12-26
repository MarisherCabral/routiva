# Deployment (not yet performed)

1. Database: managed PostgreSQL with PostGIS.
2. API (Render or similar), root `apps/api`:
   build `npm install --include=dev && npm run build && npm run db:migrate && npm run db:import`, start `npm start`.
   Set NODE_ENV=production, DATABASE_URL (with TLS), WEB_ORIGIN, TRUST_PROXY (proxies in front, including Vercel's rewrite),
   and ANTHROPIC_API_KEY if wanted. Check the rate limiter sees real client addresses.
3. Web (Vercel or similar), root `apps/web` (keep "include files outside the root directory" on): build `npm run build`, output `dist`.
   Put the API host in `vercel.json`. Run `npm run fetch:routes` and commit `public/route-lines.json` first.
4. Map tiles come from OpenFreeMap; check its terms before launch.
