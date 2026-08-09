# MedInsight — System Architecture

**Brand:** MedInsight · **Domain:** medinsight.news  
**Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, PostgreSQL (Prisma), NextAuth, provider-agnostic adapters

## Overview

MedInsight is a healthcare-first international digital publishing platform. Healthcare is the primary vertical; the category system is dynamic and not hard-limited to health.

## High-level components

| Layer | Responsibility |
|-------|----------------|
| Public site | SSR/RSC pages: homepage, news, categories, articles, authors, search, directory, legal |
| Newsroom CMS | RBAC admin: editorial queue, articles, media, sources, AI, ads, analytics, settings |
| Domain services | Editorial, ingestion, AI, SEO, ads, search, analytics, social, directory |
| Data | PostgreSQL + S3-compatible object storage |
| Jobs | Cron-triggered ingest, autopublish, social, newsletter draft generation |
| Edge | CDN (Cloudflare), caching headers, image optimization |

## Request flow

1. Reader hits CDN → Next.js RSC page
2. Page loads articles via Prisma (published only)
3. Analytics event recorded (first-party + optional GA4)
4. Ad slots render via `AdProvider` (AdSense or stub)

## Admin flow

1. Authenticated user with RBAC permissions
2. Server Actions / Route Handlers mutate content
3. Audit log records privileged actions
4. Editorial status machine gates publish

## Non-goals (Phase 1)

OpenSearch, full Google Ad Manager, multi-language UI, paid directory checkout, live WhatsApp/Telegram production APIs.

## Extensibility

All vendor integrations sit behind interfaces (`AIService`, `NewsProvider`, `EmailProvider`, `StorageProvider`, `AdProvider`) so providers can be swapped without rewriting domain logic.
