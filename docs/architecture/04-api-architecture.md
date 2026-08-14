# Habari Mali — API Architecture

## Public

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/search` | Full-text search with filters |
| POST | `/api/newsletter/subscribe` | Topic-aware subscribe |
| POST | `/api/analytics/event` | First-party page/engagement events |
| GET | `/sitemap.xml` | Standard sitemap |
| GET | `/news-sitemap.xml` | Google News sitemap |
| GET | `/robots.txt` | Crawler rules |

## Admin (session + RBAC)

Server Actions under `app/(admin)/admin/**/actions.ts` for mutations.  
REST where useful:

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/admin/ingest/run` | Trigger ingestion |
| POST | `/api/admin/ai/*` | AI assist endpoints |
| GET | `/api/admin/analytics/summary` | Dashboard metrics |

## Cron (Bearer `CRON_SECRET`)

| Path | Job |
|------|-----|
| `/api/cron/ingest` | Fetch NewsAPI/RSS, dedupe, cluster |
| `/api/cron/autopublish` | Apply editorial rules / auto-publish |
| `/api/cron/social` | Publish approved scheduled social posts |
| `/api/cron/newsletter-draft` | Generate digest drafts from recent publish |

## Conventions

- Zod validation on all inputs
- Rate limits on auth, search, subscribe
- Never expose provider API keys to the client
- Audit log on privileged mutations
