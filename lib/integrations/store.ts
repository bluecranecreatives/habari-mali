import { prisma } from "@/lib/db";
import {
  getTemplate,
  type IntegrationCategory,
  type IntegrationTemplate,
} from "@/lib/integrations/catalog";
import { openSecrets, sealSecrets } from "@/lib/security/secrets";

export type IntegrationRecord = {
  id: string;
  slug: string;
  category: string;
  name: string;
  driver: string;
  isEnabled: boolean;
  isPrimary: boolean;
  config: Record<string, string>;
  secrets: Record<string, string>;
  notes: string | null;
  sortOrder: number;
  updatedAt: Date;
};

function parseConfig(raw: string): Record<string, string> {
  try {
    const v = JSON.parse(raw || "{}") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (val == null) continue;
      out[k] = String(val);
    }
    return out;
  } catch {
    return {};
  }
}

function mapRow(row: {
  id: string;
  slug: string;
  category: string;
  name: string;
  driver: string;
  isEnabled: boolean;
  isPrimary: boolean;
  configJson: string;
  secretsJson: string;
  notes: string | null;
  sortOrder: number;
  updatedAt: Date;
}): IntegrationRecord {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    name: row.name,
    driver: row.driver,
    isEnabled: row.isEnabled,
    isPrimary: row.isPrimary,
    config: parseConfig(row.configJson),
    secrets: openSecrets(row.secretsJson),
    notes: row.notes,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt,
  };
}

export function maskSecret(value: string) {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

export async function listIntegrations(category?: IntegrationCategory) {
  const rows = await prisma.integration.findMany({
    where: category ? { category } : undefined,
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(mapRow);
}

export async function getIntegrationBySlug(slug: string) {
  const row = await prisma.integration.findUnique({ where: { slug } });
  return row ? mapRow(row) : null;
}

export async function getPrimaryIntegration(category: IntegrationCategory) {
  const primary = await prisma.integration.findFirst({
    where: { category, isEnabled: true, isPrimary: true },
    orderBy: { updatedAt: "desc" },
  });
  if (primary) return mapRow(primary);
  const fallback = await prisma.integration.findFirst({
    where: { category, isEnabled: true },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return fallback ? mapRow(fallback) : null;
}

export async function getEnabledByDriver(category: IntegrationCategory, driver: string) {
  const row = await prisma.integration.findFirst({
    where: { category, driver, isEnabled: true },
    orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
  });
  return row ? mapRow(row) : null;
}

export type UpsertIntegrationInput = {
  id?: string;
  templateSlug?: string;
  slug?: string;
  category?: IntegrationCategory;
  name?: string;
  driver?: string;
  isEnabled?: boolean;
  isPrimary?: boolean;
  notes?: string | null;
  config?: Record<string, string>;
  secrets?: Record<string, string>;
  /** Secrets keyed; empty string means keep existing */
  secretUpdates?: Record<string, string>;
};

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

export async function upsertIntegration(input: UpsertIntegrationInput) {
  const template: IntegrationTemplate | undefined = input.templateSlug
    ? getTemplate(input.templateSlug)
    : undefined;

  const existing = input.id
    ? await prisma.integration.findUnique({ where: { id: input.id } })
    : null;

  const category = input.category || template?.category || existing?.category;
  const driver = input.driver || template?.driver || existing?.driver;
  const name = input.name || template?.name || existing?.name;
  if (!category || !driver || !name) {
    throw new Error("category, driver, and name are required");
  }

  const baseSlug =
    input.slug ||
    existing?.slug ||
    template?.slug ||
    slugify(name);
  let slug = baseSlug;

  if (!existing) {
    const clash = await prisma.integration.findUnique({ where: { slug } });
    if (clash) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }
  }

  const prevSecrets = existing ? openSecrets(existing.secretsJson) : {};
  const prevConfig = existing ? parseConfig(existing.configJson) : {};
  const nextConfig = { ...prevConfig, ...(input.config || {}) };

  const nextSecrets = { ...prevSecrets };
  const secretSource = input.secretUpdates || input.secrets || {};
  for (const [k, v] of Object.entries(secretSource)) {
    if (v === undefined) continue;
    if (v === "" || v.startsWith("••••")) continue; // keep existing
    nextSecrets[k] = v;
  }

  const sealed = sealSecrets(nextSecrets);

  const isPrimary = input.isPrimary ?? existing?.isPrimary ?? false;
  const isEnabled = input.isEnabled ?? existing?.isEnabled ?? true;

  if (isPrimary) {
    await prisma.integration.updateMany({
      where: existing
        ? { category, NOT: { id: existing.id } }
        : { category },
      data: { isPrimary: false },
    });
  }

  if (existing) {
    const row = await prisma.integration.update({
      where: { id: existing.id },
      data: {
        name,
        driver,
        category,
        isEnabled,
        isPrimary,
        notes: input.notes === undefined ? existing.notes : input.notes,
        configJson: JSON.stringify(nextConfig),
        secretsJson: sealed,
      },
    });
    return mapRow(row);
  }

  const row = await prisma.integration.create({
    data: {
      slug,
      name,
      driver,
      category,
      isEnabled,
      isPrimary,
      notes: input.notes || null,
      configJson: JSON.stringify(nextConfig),
      secretsJson: sealed,
    },
  });
  return mapRow(row);
}

export async function deleteIntegration(id: string) {
  await prisma.integration.delete({ where: { id } });
}

export async function setIntegrationEnabled(id: string, isEnabled: boolean) {
  const row = await prisma.integration.update({
    where: { id },
    data: { isEnabled },
  });
  return mapRow(row);
}

export async function setIntegrationPrimary(id: string) {
  const current = await prisma.integration.findUniqueOrThrow({ where: { id } });
  await prisma.integration.updateMany({
    where: { category: current.category },
    data: { isPrimary: false },
  });
  const row = await prisma.integration.update({
    where: { id },
    data: { isPrimary: true, isEnabled: true },
  });
  return mapRow(row);
}

/** One-time / startup: seed catalog rows from env if missing (never overwrite secrets). */
export async function ensureDefaultIntegrations() {
  const seeds: UpsertIntegrationInput[] = [
    {
      templateSlug: "openai",
      slug: "openai",
      isPrimary: true,
      config: { model: process.env.AI_MODEL || "gpt-4o-mini" },
      secrets: process.env.OPENAI_API_KEY ? { apiKey: process.env.OPENAI_API_KEY } : {},
      isEnabled: Boolean(process.env.OPENAI_API_KEY) || (process.env.AI_PROVIDER || "") === "openai",
    },
    {
      templateSlug: "ayrshare",
      slug: "ayrshare",
      isPrimary: true,
      secrets: {
        ...(process.env.AYRSHARE_API_KEY ? { apiKey: process.env.AYRSHARE_API_KEY } : {}),
        ...(process.env.AYRSHARE_PROFILE_KEY
          ? { profileKey: process.env.AYRSHARE_PROFILE_KEY }
          : {}),
      },
      isEnabled: Boolean(process.env.AYRSHARE_API_KEY),
    },
    {
      templateSlug: "guardian",
      slug: "guardian",
      secrets: process.env.GUARDIAN_API_KEY ? { apiKey: process.env.GUARDIAN_API_KEY } : {},
      isEnabled: Boolean(process.env.GUARDIAN_API_KEY),
    },
    {
      templateSlug: "newsapi",
      slug: "newsapi",
      secrets: process.env.NEWS_API_KEY ? { apiKey: process.env.NEWS_API_KEY } : {},
      isEnabled: Boolean(process.env.NEWS_API_KEY),
    },
    {
      templateSlug: "rss",
      slug: "rss",
      isPrimary: true,
      isEnabled: true,
    },
    {
      templateSlug: "resend",
      slug: "resend",
      isPrimary: true,
      config: { from: process.env.EMAIL_FROM || "editorial@habarimali.news" },
      secrets: process.env.RESEND_API_KEY ? { apiKey: process.env.RESEND_API_KEY } : {},
      isEnabled: Boolean(process.env.RESEND_API_KEY),
    },
  ];

  for (const seed of seeds) {
    const slug = seed.slug!;
    const existing = await prisma.integration.findUnique({ where: { slug } });
    if (existing) continue;
    await upsertIntegration(seed);
  }
}
