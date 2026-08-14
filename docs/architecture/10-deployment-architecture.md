# Habari Mali — Deployment Architecture

## Local (SQLite)

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run launch:check
npm run dev
```

Optional local Postgres (requires Docker):

```bash
docker compose up -d
npm run db:use-postgres
# set DATABASE_URL=postgresql://Habari Mali:Habari Mali@localhost:5432/Habari Mali?schema=public
npx prisma db push && npm run db:seed
```

Admin login uses `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (default local: `admin@Habari Mali.news` / `admin123!`).

## Soft launch on Vercel (you: domain DNS + Stripe)

1. Create Neon / Supabase / RDS **Postgres**.
2. Locally or in CI: `npm run db:use-postgres` (commit schema with `provider = "postgresql"` for the deploy branch, or run in build step).
3. Set Vercel env from `.env.example` — start with the Vercel URL for `NEXT_PUBLIC_SITE_URL` + `NEXTAUTH_URL`, then switch to `https://Habari Mali.news` after DNS.
4. Build command suggestion: `npx prisma generate && npx prisma db push && next build`
5. Seed once with a strong `ADMIN_PASSWORD` (never leave `admin123!` in production).
6. Set `CRON_SECRET` — Vercel Cron sends `Authorization: Bearer $CRON_SECRET`.
7. Set `STORAGE_PROVIDER=s3` (S3 or Cloudflare R2 via `S3_ENDPOINT` + `S3_PUBLIC_URL`).
8. Optional: `RESEND_API_KEY` after you verify `EMAIL_FROM` on your domain.
9. **You:** DNS + Stripe keys. Until Stripe is live, Plus checkout is blocked in production (no free stub).

## Production target

| Piece | Recommendation |
|-------|----------------|
| App | Vercel (`vercel.json` crons) or Docker (`Dockerfile`) |
| DB | Neon / Supabase / RDS Postgres (`npm run db:use-postgres`) |
| Storage | S3 or R2 (`STORAGE_PROVIDER=s3`) |
| CDN | Cloudflare in front of the app |
| Cron | Vercel crons → `/api/cron/*` |
| Email | Resend after domain verify |
| Billing | Stripe (owner-configured) |
| Social / AI | Admin → Integrations |

## Required secrets

- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_SITE_URL`
- `CRON_SECRET`
- `DATABASE_URL` (Postgres in production)
- Strong `ADMIN_PASSWORD` for first seed

Generate locals: `npm run secrets:generate`

## Health

`GET /api/health` — DB + readiness flags (no secret values).

## Scaling path

Horizontal app instances + managed Postgres + CDN; later OpenSearch for search; queue workers when ingest/social volume grows.
