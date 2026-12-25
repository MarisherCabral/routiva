# Security baseline

In place: Argon2id; hashed server-side sessions with rotation, expiry and revocation; HttpOnly SameSite=Lax cookies
(Secure and `__Host-` in production); Origin and CSRF token checks; login and API rate limits; Zod validation;
Prisma parameterised queries; Helmet; restricted CORS; 10 KB body limit; generic errors; role checks on the server.

Not yet in place, required before public launch: email verification, account recovery, admin MFA,
account and data deletion, a shared rate-limit store (current limits are per server process), audit log writing,
least-privilege database role, backups with a tested restore, monitoring, privacy policy and Data Privacy Act review,
and security testing. Registration currently reveals whether an email is taken; email verification fixes that.

`npm audit` (25 Dec 2026): web 0 findings. API: 4 high findings inside Prisma's command-line configuration tooling
(`deepmerge-ts`, `effect`). Recheck when Prisma ships an update.
