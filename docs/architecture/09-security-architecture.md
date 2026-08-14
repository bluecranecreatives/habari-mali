# Habari Mali — Security Architecture

- NextAuth credentials sessions; secure cookies
- RBAC middleware on `/admin` and admin APIs
- Zod validation; parameterized Prisma queries (SQLi protection)
- XSS: sanitize article HTML on render; CSP headers
- CSRF: Next.js Server Actions origin checks
- Rate limiting on auth, search, subscribe
- Secure uploads: MIME allowlist, size caps
- Secrets only in server env; never in client bundles
- Audit logs for privileged actions
- Backup/recovery: managed Postgres PITR + documented restore runbook in deployment doc
