import type { RawNewsItem } from "@/lib/news/types";

function decodeXml(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string) {
  const re = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i");
  const m = block.match(re);
  return m ? decodeXml(m[1]) : "";
}

function attr(block: string, name: string, attrName: string) {
  const re = new RegExp(`<${name}[^>]*${attrName}=["']([^"']+)["'][^>]*/?>`, "i");
  const m = block.match(re);
  return m?.[1] || "";
}

export async function fetchRssFeed(feedUrl: string, limit = 10): Promise<RawNewsItem[]> {
  const res = await fetch(feedUrl, {
    headers: {
      "User-Agent": "MedInsightBot/1.0 (+https://medinsight.news; news aggregation metadata)",
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) {
    throw new Error(`RSS fetch failed (${res.status}) for ${feedUrl}`);
  }
  const xml = await res.text();
  const channelTitle = tag(xml, "title") || feedUrl;
  const items = xml.match(/<item[\s\S]*?<\/item>/gi) || xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];

  return items.slice(0, limit).map((block) => {
    const title = tag(block, "title");
    const link =
      tag(block, "link") ||
      attr(block, "link", "href") ||
      tag(block, "guid") ||
      tag(block, "id");
    const description = tag(block, "description") || tag(block, "summary") || tag(block, "content");
    const publishedAt =
      tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || undefined;
    const imageUrl =
      attr(block, "enclosure", "url") ||
      attr(block, "media:content", "url") ||
      attr(block, "media:thumbnail", "url") ||
      undefined;

    return {
      title: title || "Untitled",
      description: description?.slice(0, 500),
      url: link,
      imageUrl,
      publishedAt: publishedAt ? new Date(publishedAt).toISOString() : undefined,
      sourceName: channelTitle.slice(0, 80),
      externalId: link,
    };
  }).filter((i) => i.title && i.url && i.url.startsWith("http"));
}

export async function fetchManyRssFeeds(feeds: string[], maxTotal = 20): Promise<RawNewsItem[]> {
  const perFeed = Math.max(3, Math.ceil(maxTotal / Math.max(feeds.length, 1)));
  const results: RawNewsItem[] = [];
  for (const feed of feeds) {
    try {
      const items = await fetchRssFeed(feed, perFeed);
      results.push(...items);
    } catch (err) {
      console.warn("[rss]", feed, err instanceof Error ? err.message : err);
    }
  }
  // de-dupe by URL
  const seen = new Set<string>();
  const unique = results.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });
  return unique.slice(0, maxTotal);
}
