# Habari Mali — Folder Structure

```
/
├── app/
│   ├── (public)/           # Public marketing & editorial pages
│   ├── (admin)/admin/      # Newsroom CMS
│   ├── api/                # Route handlers (auth, cron, analytics, search)
│   ├── layout.tsx
│   ├── robots.ts
│   └── sitemap.ts
├── components/
│   ├── ads/
│   ├── editorial/
│   ├── layout/
│   ├── marketing/
│   ├── search/
│   └── ui/
├── lib/
│   ├── ai/
│   ├── analytics/
│   ├── ads/
│   ├── auth/
│   ├── directory/
│   ├── editorial/
│   ├── news/
│   ├── search/
│   ├── seo/
│   ├── social/
│   ├── email/
│   ├── storage/
│   ├── db.ts
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── docs/architecture/
├── public/
├── .env.example
└── package.json
```

Single Next.js application (not a monorepo) for Phase 1. Domain logic lives under `lib/` for future extraction.
