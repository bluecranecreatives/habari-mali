# Habari Mali — SEO Architecture

## URL design

- `/` homepage  
- `/news` latest  
- `/category/[slug]` dynamic categories  
- `/article/[slug]`  
- `/author/[slug]`  
- `/topic/[slug]` tags/topics  
- `/search`  
- `/directory`, `/directory/[slug]`  

Canonical URLs via `NEXT_PUBLIC_SITE_URL`.

## Structured data

Organization, WebSite + SearchAction, NewsArticle/Article, Person, BreadcrumbList, FAQ where present.

## Feeds & crawlers

`sitemap.ts`, `news-sitemap.xml`, `robots.ts`. Open Graph + Twitter/X cards on all article pages.

## E-E-A-T

Author credentials, editorial policies, corrections, AI disclosure, medical reviewer, source citations, About / Editorial Standards.
