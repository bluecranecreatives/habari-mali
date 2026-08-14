export const EditorialStatus = {
  DRAFT: "DRAFT",
  AI_REVIEW: "AI_REVIEW",
  FACT_CHECK: "FACT_CHECK",
  EDITOR_REVIEW: "EDITOR_REVIEW",
  APPROVED: "APPROVED",
  PUBLISHED: "PUBLISHED",
  SCHEDULED: "SCHEDULED",
  REJECTED: "REJECTED",
  CORRECTED: "CORRECTED",
} as const;

export type EditorialStatus = (typeof EditorialStatus)[keyof typeof EditorialStatus];

export const ContentType = {
  NEWS: "NEWS",
  EDUCATIONAL: "EDUCATIONAL",
  OPINION: "OPINION",
  INTERVIEW: "INTERVIEW",
  EXPLAINER: "EXPLAINER",
  VIDEO: "VIDEO",
  PODCAST: "PODCAST",
  RESEARCH: "RESEARCH",
  SPONSORED: "SPONSORED",
  FICTION: "FICTION",
} as const;

export type ContentType = (typeof ContentType)[keyof typeof ContentType];

export const ClaimRisk = {
  NONE: "NONE",
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;

export type ClaimRisk = (typeof ClaimRisk)[keyof typeof ClaimRisk];

export const ROLES = [
  "Super Admin",
  "Managing Editor",
  "Editor",
  "Journalist",
  "Contributor",
  "Markets Reviewer",
  "SEO Manager",
  "Social Media Manager",
  "Advertiser/Marketing Manager",
] as const;

export const PERMISSIONS = [
  "admin.access",
  "articles.read",
  "articles.write",
  "articles.publish",
  "articles.delete",
  "editorial.review",
  "medical.review",
  "sources.manage",
  "ai.run",
  "ingest.run",
  "media.manage",
  "users.manage",
  "roles.manage",
  "settings.manage",
  "ads.manage",
  "analytics.read",
  "social.manage",
  "newsletter.manage",
  "directory.manage",
  "seo.manage",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<string, PermissionKey[]> = {
  "Super Admin": [...PERMISSIONS],
  "Managing Editor": [
    "admin.access",
    "articles.read",
    "articles.write",
    "articles.publish",
    "articles.delete",
    "editorial.review",
    "sources.manage",
    "ai.run",
    "ingest.run",
    "media.manage",
    "analytics.read",
    "social.manage",
    "newsletter.manage",
    "seo.manage",
    "settings.manage",
  ],
  Editor: [
    "admin.access",
    "articles.read",
    "articles.write",
    "articles.publish",
    "editorial.review",
    "media.manage",
    "ai.run",
    "analytics.read",
    "seo.manage",
  ],
  Journalist: [
    "admin.access",
    "articles.read",
    "articles.write",
    "media.manage",
    "ai.run",
  ],
  Contributor: ["admin.access", "articles.read", "articles.write"],
  "Markets Reviewer": [
    "admin.access",
    "articles.read",
    "medical.review",
    "editorial.review",
  ],
  "SEO Manager": ["admin.access", "articles.read", "seo.manage", "analytics.read"],
  "Social Media Manager": [
    "admin.access",
    "articles.read",
    "social.manage",
    "ai.run",
    "analytics.read",
  ],
  "Advertiser/Marketing Manager": [
    "admin.access",
    "ads.manage",
    "analytics.read",
    "newsletter.manage",
    "directory.manage",
  ],
};

export const DEFAULT_CATEGORIES = [
  { name: "News", slug: "news", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 1 },
  { name: "Property", slug: "property", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 2 },
  { name: "Real Estate", slug: "real-estate", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 3 },
  { name: "Investment", slug: "investment", isHealthcare: true, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 4 },
  { name: "Markets", slug: "markets", isHealthcare: true, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 5 },
  { name: "Business", slug: "business", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 6 },
  { name: "Finance", slug: "finance", isHealthcare: true, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 7 },
  { name: "Economy", slug: "economy", isHealthcare: true, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 8 },
  { name: "Construction", slug: "construction", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 9 },
  { name: "Land", slug: "land", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 10 },
  { name: "Lifestyle", slug: "lifestyle", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 11 },
  { name: "Blog", slug: "blog", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 12 },
  { name: "Policy", slug: "policy", isHealthcare: true, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 13 },
  { name: "Innovation", slug: "innovation", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 14 },
  { name: "Opinion", slug: "opinion", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 15 },
  { name: "Interviews", slug: "interviews", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 16 },
  { name: "Explainers", slug: "explainers", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 17 },
  { name: "Videos", slug: "videos", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 18 },
  { name: "Podcasts", slug: "podcasts", isHealthcare: false, allowAutoPublish: false, requireHumanApproval: true, sortOrder: 19 },
  { name: "Events", slug: "events", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 20 },
  { name: "Careers", slug: "careers", isHealthcare: false, allowAutoPublish: true, requireHumanApproval: false, sortOrder: 21 },
] as const;
