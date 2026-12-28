# Status (28 Dec 2026). Pilot: Angeles City

## Built
Brand and logo loader, homepage with 3D city, light and dark; accounts and roles; route finder (up to one transfer), fare
calculator, posted tricycle matrix; map (2D/3D, OpenStreetMap route lines, terminals near me); community reports with
confirmations, moderation, points and badges; route editor and audit log; saved trips, offline app, queued reports;
AI assistant with a pop-up chat (free basic mode without a key); account deletion;
password reset and email confirmation (links print in the API window until RESEND_API_KEY and MAIL_FROM are set).
Redesign of all pages (shared page header, stop lines in jeepney colors, Explore tabs, longer About page).
Map lines drawn in jeepney colors (matched from OpenStreetMap route names; unmatched lines are dashed gray).

## Not built
Report photos, push notifications, leaderboards, user and role screens (use `npm run grant`), fare editing screens,
map markers for reports, accessibility settings panel and formal WCAG audit,
Socket.IO, shadcn/ui.

## Not verified
- Jeepney routes and tricycle zones: UNVERIFIED, from one blog and an old traffic code.
- OpenStreetMap loading and map tiles: tested here with stand-ins only. Owner reports the live map loads; color matching has not been seen on live data.
- AI assistant: tested with a simulated model only.
- Jeepney discounted fares: estimates. The owner has no posted matrix; the PHP 11.25 minimum matches Daily Tribune, 27 Sep 2026.
- Posted tricycle matrix lists PHP 125 at 6 km; its stated rate gives PHP 110. The app shows the posted figure and says so.
- Email sending through Resend: tested without the service, never with a real key.

## Needed from the owner
Landmarks in order per jeepney color (including return trips); LLM API key; hosting, database
and email accounts; a contact email.

## Decisions
OpenStreetMap routes approved by the owner. The supplied Routemark is the logo.
