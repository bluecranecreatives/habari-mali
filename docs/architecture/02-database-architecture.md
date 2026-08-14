# Habari Mali — Database Architecture

PostgreSQL via Prisma. All primary keys are UUIDs (`uuid()`).

## Core entities

- **Identity:** `User`, `Role`, `Permission`, `UserRole`, `Author`
- **Content:** `Category`, `Tag`, `Article`, `ArticleVersion`, `ArticleTag`, `Citation`, `MediaAsset`
- **Ingestion:** `Source`, `SourceArticle`, `StoryCluster`
- **Editorial/AI:** `EditorialReview`, `AiGeneration`, `AiLog`
- **Engagement:** `Newsletter`, `NewsletterSubscriber`, `AnalyticsEvent`, `SocialPost`
- **Monetization:** `Advertisement`, `AdvertiserCampaign`, `SponsoredContent`
- **Directory:** `DirectoryListing`, `DirectoryVerification`
- **Ops:** `ScheduledJob`, `AuditLog`, `Setting`

## Article model (highlights)

Title, slug (unique), subtitle, body (HTML/Markdown), featured image, author, published/updated dates, category + subcategory, tags, source attribution + original URL, reading time, related articles, SEO fields, editorial status, content type, medical disclaimer flags, medical reviewer, fact-check status, AI-assisted flag, syndicated/sponsored flags.

## Indexes

- `Article.slug` unique
- `(editorialStatus, publishedAt DESC)` for feeds
- `categoryId`, `authorId`
- Full-text: Prisma + PostgreSQL `tsvector` via raw query / `searchVector` column
- `AnalyticsEvent(type, createdAt)`, `SourceArticle(urlHash)` unique for dedup

## Soft constraints

- Healthcare categories default `requireHumanApproval = true`
- Dangerous claim articles cannot auto-publish (enforced in application layer + settings)
