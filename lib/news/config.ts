import { prisma } from "@/lib/db";
import { getEnabledByDriver } from "@/lib/integrations/store";
import {
  DEFAULT_RSS_FEEDS,
  GLOBAL_MARKET_FEEDS,
  KENYA_EAST_AFRICA_FEEDS,
  REGIONAL_MARKET_FEEDS,
} from "@/lib/news/geo-tag";

export type NewsProviderId = "rss" | "guardian" | "newsapi" | "stub";

export type NewsApiConfig = {
  enabled: boolean;
  provider: NewsProviderId;
  query: string;
  maxArticles: number;
  minCredibility: number;
  autoDraft: boolean;
  guardianApiKey: string;
  newsApiKey: string;
  rssFeeds: string[];
};

/** Regional desks + international wires — metadata only; briefs are original. */
export { DEFAULT_RSS_FEEDS, GLOBAL_MARKET_FEEDS, KENYA_EAST_AFRICA_FEEDS, REGIONAL_MARKET_FEEDS };

const KEYS = {
  enabled: "news.enabled",
  provider: "news.provider",
  query: "news.query",
  maxArticles: "news.maxArticles",
  minCredibility: "news.minCredibility",
  autoDraft: "news.autoDraft",
  guardianApiKey: "news.guardianApiKey",
  newsApiKey: "news.newsApiKey",
  rssFeeds: "news.rssFeeds",
} as const;

async function get(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function getNewsApiConfig(): Promise<NewsApiConfig> {
  const [
    enabled,
    provider,
    query,
    maxArticles,
    minCredibility,
    autoDraft,
    guardianApiKeySetting,
    newsApiKeySetting,
    rssFeedsRaw,
    guardianIntegration,
    newsApiIntegration,
    rssIntegration,
  ] = await Promise.all([
    get(KEYS.enabled, "true"),
    get(KEYS.provider, "rss"),
    get(KEYS.query, "property OR real estate OR investment OR markets OR business"),
    get(KEYS.maxArticles, "20"),
    get(KEYS.minCredibility, "50"),
    get(KEYS.autoDraft, "true"),
    get(KEYS.guardianApiKey, process.env.GUARDIAN_API_KEY || ""),
    get(KEYS.newsApiKey, process.env.NEWS_API_KEY || ""),
    get(KEYS.rssFeeds, JSON.stringify(DEFAULT_RSS_FEEDS)),
    getEnabledByDriver("news", "guardian"),
    getEnabledByDriver("news", "newsapi"),
    getEnabledByDriver("news", "rss"),
  ]);

  let rssFeeds = DEFAULT_RSS_FEEDS;
  const feedsFromIntegration = rssIntegration?.config.feeds;
  if (feedsFromIntegration) {
    rssFeeds = feedsFromIntegration
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  } else {
    try {
      const parsed = JSON.parse(rssFeedsRaw) as unknown;
      if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string")) {
        rssFeeds = parsed.filter(Boolean);
      }
    } catch {
      rssFeeds = rssFeedsRaw
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    }
  }

  const providerId = (["rss", "guardian", "newsapi", "stub"].includes(provider)
    ? provider
    : "rss") as NewsProviderId;

  return {
    enabled: enabled !== "false" && enabled !== "0",
    provider: providerId,
    query,
    maxArticles: Math.min(50, Math.max(1, Number(maxArticles) || 20)),
    minCredibility: Math.min(100, Math.max(0, Number(minCredibility) || 50)),
    autoDraft: autoDraft !== "false" && autoDraft !== "0",
    guardianApiKey:
      (guardianIntegration?.isEnabled && guardianIntegration.secrets.apiKey) ||
      guardianApiKeySetting,
    newsApiKey:
      (newsApiIntegration?.isEnabled && newsApiIntegration.secrets.apiKey) || newsApiKeySetting,
    rssFeeds,
  };
}

export async function saveNewsApiConfig(
  input: Partial<NewsApiConfig> & {
    guardianApiKey?: string;
    newsApiKey?: string;
  },
) {
  const entries: [string, string][] = [];
  if (input.enabled !== undefined) entries.push([KEYS.enabled, String(input.enabled)]);
  if (input.provider) entries.push([KEYS.provider, input.provider]);
  if (input.query !== undefined) entries.push([KEYS.query, input.query]);
  if (input.maxArticles !== undefined)
    entries.push([KEYS.maxArticles, String(input.maxArticles)]);
  if (input.minCredibility !== undefined)
    entries.push([KEYS.minCredibility, String(input.minCredibility)]);
  if (input.autoDraft !== undefined) entries.push([KEYS.autoDraft, String(input.autoDraft)]);
  if (input.guardianApiKey !== undefined)
    entries.push([KEYS.guardianApiKey, input.guardianApiKey]);
  if (input.newsApiKey !== undefined) entries.push([KEYS.newsApiKey, input.newsApiKey]);
  if (input.rssFeeds) entries.push([KEYS.rssFeeds, JSON.stringify(input.rssFeeds)]);

  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
}

export function maskSecret(value: string) {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}
