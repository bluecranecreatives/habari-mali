# MedInsight — AI Architecture

## AIService interface

Provider-agnostic service (`lib/ai/types.ts`):

- `generateArticle` — original reporting-style brief from sources
- `summarizeArticle`
- `classifyArticle` — category, tags, content type, risk flags
- `generateSEO` — title, meta description, slug suggestions
- `generateSocialPost` — platform-specific copy
- `detectDuplicate`
- `factCheckClaims` — flag claims needing verification
- `generateNewsletter`
- `generateTags` / `generateRelatedContent`
- `suggestOutline` / `generateFAQ`

## Providers

| Provider | When |
|----------|------|
| `OpenAIProvider` | `AI_PROVIDER=openai` + `OPENAI_API_KEY` |
| `StubProvider` | Default / missing keys — deterministic fixtures |

## Content rules

- AI assists journalists; does not replace accountability
- Output must be original briefs, not scraped fulltext republication
- Always store citations + original source URLs
- Disclose AI assistance when `aiAssisted = true`
- Medical/health claims never auto-publish without human approval (default)

## Logging

Every call writes `AiGeneration` + `AiLog` (prompt hash, model, tokens, latency, success/error).
