# Habari Mali — AI Architecture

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
| `OpenAIProvider` | Primary/enabled OpenAI integration, or `AI_PROVIDER=openai` + key |
| `AnthropicProvider` | Anthropic integration / `ANTHROPIC_API_KEY` |
| `GeminiProvider` | Gemini integration / `GEMINI_API_KEY` |
| `StubProvider` | Default / missing keys — deterministic fixtures |

Admin picks the AI per Content Studio run (`getAIService(slug)`). Add/remove providers under **Admin → Integrations**.

## Content Studio

`Admin → Content Studio` (`/admin/studio`):

1. Editor writes a brief  
2. AI generates platform-adapted copy (LinkedIn, Facebook, Instagram, X, WhatsApp, Telegram)  
3. Image via DALL·E, Unsplash/Pexels, or placeholder  
4. On-screen previews per network  
5. Human checkbox confirm → `postCampaignToSocials` → connector (Ayrshare or CMS-only)

Model: `SocialCampaign` (+ linked `SocialPost` rows with optional `mediaUrl`).

## Social distribution

On article publish, AI generates platform captions as `SocialPost` rows.

**Integrations** (`Admin → Integrations`, `Integration` model): add / edit / disable / delete API providers (OpenAI, Ayrshare, Guardian, Resend, …) without code changes. Env vars remain fallbacks.

Connectors (`lib/social/connectors`):

| Provider | When |
|----------|------|
| `AyrshareConnector` | Enabled Ayrshare integration (or `AYRSHARE_API_KEY`) |
| `LocalSocialConnector` | No key — approve/schedule still works; marks CMS-only |

Cron `POST /api/cron/social` (or Admin → Social → Run publish queue / Publish now) sends approved due posts. WhatsApp is drafted for manual copy/paste.

## Content rules

- AI assists journalists; does not replace accountability
- Output must be original briefs, not scraped fulltext republication
- Always store citations + original source URLs
- Disclose AI assistance when `aiAssisted = true`
- Medical/health claims never auto-publish without human approval (default)

## Logging

Every call writes `AiGeneration` + `AiLog` (prompt hash, model, tokens, latency, success/error).
