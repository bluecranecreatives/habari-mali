import { prisma } from "@/lib/db";
import { fetchRssFeed } from "@/lib/news/rss";
import type { RawNewsItem } from "@/lib/news/types";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export type ScanProfile = {
  brand: string;
  /** Topic string used for aggregator (Bing) queries. */
  aggregatorQuery: string;
  /** GDELT boolean query (English sources). */
  gdeltQuery: string;
  /** Optional Hacker News keyword scan. */
  hnQuery?: string;
  /** Extra field-specific publisher feeds beyond the admin-configured set. */
  extraFeeds: string[];
  /** Place names for local desks (each becomes one aggregator query). */
  places: string[];
};

export type ScanStat = { ok: boolean; count: number; error?: string };

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`timeout:${label}`)), ms),
    ),
  ]);
}

function normalizeTitle(raw: string) {
  return raw.replace(/\s+/g, " ").trim();
}

function canonicalUrl(raw: string) {
  try {
    const u = new URL(raw);
    [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
      "ref",
      "source",
      "ocid",
    ].forEach((k) => u.searchParams.delete(k));
    u.hash = "";
    return u.toString();
  } catch {
    return raw;
  }
}

function titleKey(raw: string) {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/** Round-robin across source groups so no single scanner can flood the batch. */
function interleave(groups: RawNewsItem[][], maxTotal: number): RawNewsItem[] {
  const idx = groups.map(() => 0);
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const out: RawNewsItem[] = [];
  let progressed = true;
  while (out.length < maxTotal && progressed) {
    progressed = false;
    for (let g = 0; g < groups.length && out.length < maxTotal; g++) {
      const list = groups[g]!;
      while (idx[g]! < list.length) {
        const item = list[idx[g]!]!;
        idx[g] = idx[g]! + 1;
        progressed = true;
        if (!item.url) continue;
        const url = canonicalUrl(item.url);
        const tk = titleKey(item.title);
        if (seenUrl.has(url)) continue;
        if (tk && seenTitle.has(tk)) continue;
        seenUrl.add(url);
        if (tk) seenTitle.add(tk);
        out.push({ ...item, title: normalizeTitle(item.title) });
        break;
      }
    }
  }
  return out;
}

async function scanFeedList(feeds: string[], perFeed: number): Promise<RawNewsItem[]> {
  const results = await Promise.allSettled(
    feeds.map((feed) => withTimeout(fetchRssFeed(feed, perFeed), 15000, feed)),
  );
  const perFeedLists: RawNewsItem[][] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && r.value.length) {
      perFeedLists.push(r.value.map((item) => ({ ...item, feedUrl: item.feedUrl || feeds[i] })));
    } else if (r.status === "rejected") {
      console.warn("[scan] feed failed", feeds[i], String(r.reason).slice(0, 120));
    }
  });
  return interleave(perFeedLists, Math.max(12, perFeedLists.length * perFeed));
}

function unwrapBingUrl(raw: string) {
  try {
    const u = new URL(raw);
    const inner = u.searchParams.get("url");
    if (inner && /^https?:/i.test(inner)) return decodeURIComponent(inner);
    return raw;
  } catch {
    return raw;
  }
}

async function scanBing(query: string, max: number): Promise<RawNewsItem[]> {
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setmkt=en-US`;
  const items = await fetchRssFeed(url, max);
  return items.map((item) => ({
    ...item,
    url: unwrapBingUrl(item.url),
    sourceName: item.sourceName || "Bing News",
    feedUrl: `bing:${query}`,
  }));
}

function parseGdeltDate(raw?: string): string | undefined {
  if (!raw || raw.length < 15) return undefined;
  const s = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}T${raw.slice(9, 11)}:${raw.slice(11, 13)}:${raw.slice(13, 15)}Z`;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

async function scanGdelt(query: string, max: number): Promise<RawNewsItem[]> {
  const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  url.searchParams.set("query", query);
  url.searchParams.set("mode", "artlist");
  url.searchParams.set("format", "json");
  url.searchParams.set("maxrecords", String(Math.min(50, max)));
  url.searchParams.set("timespan", "2d");
  url.searchParams.set("sort", "datedesc");
  let res: Response | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(url.toString(), {
      headers: { "User-Agent": BROWSER_UA },
      cache: "no-store",
    });
    if (res.ok || res.status !== 429) break;
    // GDELT allows ~1 request / 5s per IP; back off once when throttled.
    await new Promise((r) => setTimeout(r, 6500));
  }
  if (!res || !res.ok) throw new Error(`gdelt ${res?.status ?? "no-response"}`);
  const data = (await res.json()) as {
    articles?: {
      url?: string;
      title?: string;
      seendate?: string;
      domain?: string;
      socialimage?: string;
    }[];
  };
  return (data.articles || [])
    .filter((a) => a.title && a.url)
    .slice(0, max)
    .map((a) => ({
      title: normalizeTitle(a.title!),
      url: a.url!,
      imageUrl: a.socialimage || undefined,
      publishedAt: parseGdeltDate(a.seendate),
      sourceName: a.domain || "GDELT",
      externalId: a.url,
      feedUrl: `gdelt:${query}`,
    }));
}

async function scanHackerNews(query: string, max: number): Promise<RawNewsItem[]> {
  const u = new URL("https://hn.algolia.com/api/v1/search_by_date");
  u.searchParams.set("query", query);
  u.searchParams.set("tags", "story");
  u.searchParams.set("hitsPerPage", String(Math.min(50, max * 2)));
  const res = await fetch(u.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`hn ${res.status}`);
  const data = (await res.json()) as {
    hits?: {
      objectID?: string;
      title?: string;
      url?: string | null;
      created_at?: string;
    }[];
  };
  return (data.hits || [])
    .filter((h) => h.title && h.url)
    .slice(0, max)
    .map((h) => ({
      title: normalizeTitle(h.title!),
      url: h.url!,
      publishedAt: h.created_at,
      sourceName: "Hacker News",
      externalId: h.objectID,
      feedUrl: `hn:${query}`,
    }));
}

async function scanPlaces(profile: ScanProfile, max: number): Promise<RawNewsItem[]> {
  const perPlace = Math.max(3, Math.ceil(max / Math.max(profile.places.length, 1)));
  const results = await Promise.allSettled(
    profile.places.map((place) =>
      withTimeout(
        scanBing(`${place} ${profile.aggregatorQuery}`, perPlace),
        18000,
        `place:${place}`,
      ),
    ),
  );
  const lists: RawNewsItem[][] = [];
  results.forEach((r) => {
    if (r.status === "fulfilled" && r.value.length) lists.push(r.value);
  });
  return interleave(lists, max);
}

async function persistHealth(stats: Record<string, ScanStat>) {
  const payload = JSON.stringify({ at: new Date().toISOString(), stats });
  await prisma.setting.upsert({
    where: { key: "news.scanHealth" },
    update: { value: payload },
    create: { key: "news.scanHealth", value: payload },
  });
}

/**
 * Multi-source scan: publisher RSS, field-specific feeds, aggregator (Bing),
 * GDELT 2.0 and optional Hacker News — each isolated so one failure cannot
 * starve the desk. Results are round-robined and de-duplicated.
 */
export async function runScans(
  profile: ScanProfile,
  feeds: string[],
  maxTotal = 40,
): Promise<RawNewsItem[]> {
  const allFeeds = Array.from(new Set([...feeds, ...profile.extraFeeds])).filter(Boolean);
  const stats: Record<string, ScanStat> = {};

  const run = async (
    id: string,
    fn: () => Promise<RawNewsItem[]>,
    timeoutMs: number,
  ): Promise<RawNewsItem[]> => {
    try {
      const items = await withTimeout(fn(), timeoutMs, id);
      stats[id] = { ok: true, count: items.length };
      return items;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      stats[id] = { ok: false, count: 0, error: message.slice(0, 160) };
      console.warn(`[scan] ${id} failed:`, message.slice(0, 160));
      return [];
    }
  };

  const rssTarget = Math.max(14, Math.ceil(maxTotal * 0.5));
  const perFeed = Math.max(3, Math.ceil((rssTarget * 1.4) / Math.max(allFeeds.length, 1)));

  const [rss, desks, gdelt, bing, hn] = await Promise.all([
    run("rss", () => scanFeedList(allFeeds, perFeed), 45000),
    run("desks", () => scanPlaces(profile, Math.max(6, Math.ceil(maxTotal * 0.25))), 35000),
    run("gdelt", () => scanGdelt(profile.gdeltQuery, Math.max(8, Math.ceil(maxTotal * 0.25))), 40000),
    run("bing", () => scanBing(profile.aggregatorQuery, Math.max(8, Math.ceil(maxTotal * 0.25))), 20000),
    profile.hnQuery
      ? run("hn", () => scanHackerNews(profile.hnQuery!, 8), 15000)
      : Promise.resolve([] as RawNewsItem[]),
  ]);

  const merged = interleave([rss, desks, gdelt, bing, hn], maxTotal);
  await persistHealth(stats).catch(() => {});
  console.info(
    `[scan] ${profile.brand}: ${merged.length} items — ` +
      Object.entries(stats)
        .map(([id, s]) => `${id}=${s.ok ? s.count : "err"}`)
        .join(" "),
  );
  return merged;
}
