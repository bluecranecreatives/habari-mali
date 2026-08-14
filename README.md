# Habari Mali

Property, investment, and business news for Kenya, East Africa, and global markets (`habarimali.news`).

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma (SQLite local → PostgreSQL production)
- NextAuth credentials + RBAC
- Provider abstractions: AI, News, Email, Ads, Storage, Social, Billing — **Admin → Integrations**

## Quick start

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

- Site: http://localhost:3000
- CMS: http://localhost:3000/admin  
- Admin (local default): `admin@habarimali.news` / `admin123!` — set `ADMIN_PASSWORD` before production seed

## Launch helpers

```bash
npm run secrets:generate    # strong NEXTAUTH_SECRET / CRON_SECRET / INTEGRATION_SECRETS_KEY
npm run launch:check        # soft-launch readiness (no secrets printed)
npm run db:use-postgres     # flip schema for Neon/Supabase/RDS before deploy
```

See [`docs/architecture/10-deployment-architecture.md`](docs/architecture/10-deployment-architecture.md). **Domain DNS and Stripe** are yours; the app blocks free Plus stubs in production until Stripe is wired.

## Architecture docs

See [`docs/architecture/`](docs/architecture/).

## Cron jobs

Authorize with `Authorization: Bearer $CRON_SECRET` (also `?secret=` / `x-cron-secret`). Scheduled in `vercel.json`:

- `POST /api/cron/ingest`
- `POST /api/cron/autopublish`
- `POST /api/cron/social`
- `POST /api/cron/newsletter-draft`

## Content Studio

Admin → **Content Studio**: brief an AI, preview social posts, confirm, publish via Ayrshare (or CMS-only). Keys under **Integrations**.

## Environment

Missing external keys degrade to stubs. Billing stub is **off** in production. Vars: `.env.example`.

## Editorial safety

Investment, markets, and finance categories default to human approval. High-risk return or valuation language forces editor review. Ingestion stores metadata and generates original attributed briefs — not full republished articles.
