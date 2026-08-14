export type IntegrationCategory =
  | "ai"
  | "news"
  | "social"
  | "email"
  | "ads"
  | "analytics"
  | "storage"
  | "billing"
  | "other";

export type IntegrationField = {
  key: string;
  label: string;
  secret?: boolean;
  placeholder?: string;
  /** When true, stored in configJson instead of secretsJson */
  config?: boolean;
};

export type IntegrationTemplate = {
  slug: string;
  category: IntegrationCategory;
  name: string;
  driver: string;
  description: string;
  fields: IntegrationField[];
};

/** Built-in templates — pick one when adding. Custom driver always available. */
export const INTEGRATION_TEMPLATES: IntegrationTemplate[] = [
  {
    slug: "openai",
    category: "ai",
    name: "OpenAI",
    driver: "openai",
    description: "Article briefs, SEO, social captions, newsletters, DALL·E images",
    fields: [
      { key: "apiKey", label: "API key", secret: true, placeholder: "sk-..." },
      { key: "model", label: "Model", config: true, placeholder: "gpt-4o-mini" },
    ],
  },
  {
    slug: "anthropic",
    category: "ai",
    name: "Anthropic Claude",
    driver: "anthropic",
    description: "Alternate AI for briefs and social campaign copy",
    fields: [
      { key: "apiKey", label: "API key", secret: true, placeholder: "sk-ant-..." },
      { key: "model", label: "Model", config: true, placeholder: "claude-3-5-sonnet-latest" },
    ],
  },
  {
    slug: "gemini",
    category: "ai",
    name: "Google Gemini",
    driver: "gemini",
    description: "Alternate AI for social campaign generation",
    fields: [
      { key: "apiKey", label: "API key", secret: true },
      { key: "model", label: "Model", config: true, placeholder: "gemini-1.5-flash" },
    ],
  },
  {
    slug: "ayrshare",
    category: "social",
    name: "Ayrshare",
    driver: "ayrshare",
    description: "Post to LinkedIn, X, Facebook, Instagram, Telegram",
    fields: [
      { key: "apiKey", label: "API key", secret: true },
      { key: "profileKey", label: "Profile key (optional)", secret: true },
    ],
  },
  {
    slug: "unsplash",
    category: "other",
    name: "Unsplash",
    driver: "unsplash",
    description: "Open-license stock photos for social campaigns",
    fields: [{ key: "apiKey", label: "Access key", secret: true }],
  },
  {
    slug: "pexels",
    category: "other",
    name: "Pexels",
    driver: "pexels",
    description: "Open stock photos fallback for social campaigns",
    fields: [{ key: "apiKey", label: "API key", secret: true }],
  },
  {
    slug: "guardian",
    category: "news",
    name: "The Guardian Open Platform",
    driver: "guardian",
    description: "Property, investment, and business news ingest",
    fields: [{ key: "apiKey", label: "API key", secret: true }],
  },
  {
    slug: "newsapi",
    category: "news",
    name: "NewsAPI",
    driver: "newsapi",
    description: "Additional news search ingest",
    fields: [{ key: "apiKey", label: "API key", secret: true }],
  },
  {
    slug: "rss",
    category: "news",
    name: "RSS feeds",
    driver: "rss",
    description: "Free curated property, investment, and business RSS (no key)",
    fields: [
      {
        key: "feeds",
        label: "Feed URLs (one per line)",
        config: true,
        placeholder: "https://...",
      },
    ],
  },
  {
    slug: "resend",
    category: "email",
    name: "Resend",
    driver: "resend",
    description: "Transactional email / newsletter delivery",
    fields: [
      { key: "apiKey", label: "API key", secret: true },
      { key: "from", label: "From address", config: true, placeholder: "editorial@habarimali.news" },
    ],
  },
  {
    slug: "adsense",
    category: "ads",
    name: "Google AdSense",
    driver: "adsense",
    description: "Ad fill (also editable under Ads)",
    fields: [
      { key: "clientId", label: "Publisher / client ID", config: true, placeholder: "ca-pub-..." },
    ],
  },
  {
    slug: "ga",
    category: "analytics",
    name: "Google Analytics",
    driver: "ga",
    description: "Site analytics measurement ID",
    fields: [
      {
        key: "measurementId",
        label: "Measurement ID",
        config: true,
        placeholder: "G-XXXXXXXX",
      },
    ],
  },
  {
    slug: "stripe",
    category: "billing",
    name: "Stripe",
    driver: "stripe",
    description: "Habari Mali Plus subscriptions (Checkout + Customer Portal)",
    fields: [
      { key: "secretKey", label: "Secret key", secret: true, placeholder: "sk_live_… or sk_test_…" },
      { key: "webhookSecret", label: "Webhook signing secret", secret: true, placeholder: "whsec_…" },
      {
        key: "priceId",
        label: "Plus monthly Price ID",
        config: true,
        placeholder: "price_…",
      },
      {
        key: "publishableKey",
        label: "Publishable key (optional)",
        config: true,
        placeholder: "pk_…",
      },
    ],
  },
  {
    slug: "custom",
    category: "other",
    name: "Custom / other API",
    driver: "custom",
    description: "Store any future provider until a dedicated driver exists",
    fields: [
      { key: "apiKey", label: "API key / token", secret: true },
      { key: "baseUrl", label: "Base URL", config: true },
      { key: "extra", label: "Extra config (JSON or notes)", config: true },
    ],
  },
];

export const INTEGRATION_CATEGORIES: { id: IntegrationCategory; label: string }[] = [
  { id: "ai", label: "AI" },
  { id: "news", label: "News ingest" },
  { id: "social", label: "Social" },
  { id: "email", label: "Email" },
  { id: "billing", label: "Billing" },
  { id: "ads", label: "Ads" },
  { id: "analytics", label: "Analytics" },
  { id: "storage", label: "Storage" },
  { id: "other", label: "Other" },
];

export function getTemplate(slug: string) {
  return INTEGRATION_TEMPLATES.find((t) => t.slug === slug);
}
