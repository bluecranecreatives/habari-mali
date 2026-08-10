# MedInsight

International healthcare-first digital news and information platform (`medinsight.news`).

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- PostgreSQL-ready Prisma schema (SQLite for local development)
- NextAuth credentials + RBAC
- Provider abstractions: AI, News, Email, Ads, Storage, Social — managed via **Admin → Integrations** (add / edit / disable / delete)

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
- Admin: `admin@medinsight.news` / `admin123!`

## Architecture docs

See [`docs/architecture/`](docs/architecture/) for system, database, API, AI, editorial, monetization, SEO, security, and deployment architecture.

## Cron jobs

Authorize with `Authorization: Bearer $CRON_SECRET`:

- `POST /api/cron/ingest`
- `POST /api/cron/autopublish`
- `POST /api/cron/social`
- `POST /api/cron/newsletter-draft`

## Content Studio

Admin → **Content Studio**: brief an AI (OpenAI / Anthropic / Gemini / stub), preview Facebook / Instagram / X / LinkedIn / WhatsApp / Telegram, attach open-source or AI images, confirm, then post via Ayrshare (or CMS-only). Manage keys under **Integrations**.

## Environment

Missing external keys degrade to stubs (never fake live NewsAPI/OpenAI traffic). Required production vars are listed in `.env.example`.

## Editorial safety

Healthcare categories default to human approval. High-risk medication/treatment/diagnosis/emergency language forces editor review. AI does not republish full copyrighted articles—ingestion stores metadata and generates original attributed briefs.
