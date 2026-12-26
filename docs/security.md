# Security baseline

In place: Argon2id; hashed server-side sessions with rotation, expiry and revocation; HttpOnly SameSite=Lax cookies
(Secure and `__Host-` in production); Origin and CSRF token checks; login and API rate limits; Zod validation;
Prisma parameterised queries; Helmet; restricted CORS; 10 KB body limit; generic errors; role checks on the server.

Not yet in place, required before public launch: email verification, account recovery, admin MFA,
a shared rate-limit store (current limits are per server process), least-privilege database role, backups with a tested restore, monitoring, privacy policy and Data Privacy Act review,
and security testing. Registration currently reveals whether an email is taken; email verification fixes that.

Also in place: password-confirmed account deletion, audit log for route edits, moderation and role grants, report rate limit,
assistant limited to read-only backend tools with validated arguments. Report photos are not accepted.

`npm audit` (26 Dec 2026): production dependencies of the web app, 0 findings. 4 moderate findings in the web build tooling
(`workbox-build`) and 4 high in Prisma's command-line configuration tooling in the API. Recheck as updates ship.
