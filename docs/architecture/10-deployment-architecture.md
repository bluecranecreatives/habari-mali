# MedInsight — Deployment Architecture

## Local

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Optional Postgres via Docker:

```bash
docker compose up -d
# then set DATABASE_URL="postgresql://medinsight:medinsight@localhost:5432/medinsight"
npx prisma db push
```

## Production target

| Piece | Recommendation |
|-------|----------------|
| App | Vercel (see `vercel.json` crons) or any Node 20+ host |
| DB | Neon / Supabase / RDS Postgres |
| Storage | `STORAGE_PROVIDER=s3` + bucket credentials (or local disk on a single VM) |
| CDN | Cloudflare in front of the app |
| Cron | Vercel crons **or** external scheduler → `/api/cron/*` with `Authorization: Bearer $CRON_SECRET` |
| Email | Resend (`RESEND_API_KEY`) |
| Social | Ayrshare integration in Admin → Integrations |
| AI | OpenAI / Anthropic / Gemini via Integrations |
| Analytics | GA4 + first-party `/api/analytics/event` |

## Required secrets

- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_SITE_URL`
- `CRON_SECRET`
- `DATABASE_URL` (Postgres in production)

## Health

`GET /api/health` — DB + provider/integration status (no secret values).

## Scaling path

Horizontal app instances + managed Postgres + CDN; later OpenSearch for search; queue workers when ingest/social volume grows.
