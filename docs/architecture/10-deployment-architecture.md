# MedInsight — Deployment Architecture

## Target

- App: Vercel or Cloudflare-compatible Node host
- DB: Neon / Supabase Postgres
- Storage: S3-compatible or Supabase Storage
- CDN: Cloudflare
- Cron: platform cron → `/api/cron/*` with `Authorization: Bearer CRON_SECRET`
- Email: Resend
- Analytics: GA4 + first-party events

## Environment

See `.env.example`. Missing providers degrade to stubs with admin banners — never fake live external data.

## Scaling path

Horizontal app instances + managed Postgres + CDN caching + later OpenSearch for search; object storage for media; queue worker extraction when job volume grows.

## Health checks

`/api/health` returns DB connectivity and provider configuration status (booleans only, no secrets).
