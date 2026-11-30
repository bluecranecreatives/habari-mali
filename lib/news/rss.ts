import type { RawNewsItem } from "@/lib/news/types";
import { isWeakImageUrl } from "@/lib/media/image-loader";

function decodeXml(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string) {
  const re = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i");
  const m = block.match(re);
  return m ? decodeXml(m[1]) : "";
}

function decodeAttr(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function attr(block: string, name: string, attrName: string) {
  const re = new RegExp(`<${name}[^>]*${attrName}=["']([^"']+)["'][^>]*/?>`, "i");
  const m = block.match(re);
  return m?.[1] ? decodeAttr(m[1]) : "";
}

function looksLikeImage(url: string, type = "") {
  if (type && !type.startsWith("image") && type !== "jpg" && type !== "jpeg") return false;
  return /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(url) || /\/image|media\.|ichef\.|guim\.|unsplash/i.test(url);
}

function pickBestImage(block: string): string | undefined {
  const candidates: { url: string; w: number }[] = [];

  const mediaRe = /<(?:media:content|media:thumbnail|enclosure)([^>]+)>/gi;
  let m: RegExpExecArray | null;
  while ((m = mediaRe.exec(block))) {
    const attrs = m[1];
    const url = /(?:url|href)=["']([^"']+)["']/i.exec(attrs)?.[1];
    const w = Number(/(?:width)=["'](\d+)["']/i.exec(attrs)?.[1] || 0);
    const type = /type=["']([^"']+)["']/i.exec(attrs)?.[1] || "";
    if (url && looksLikeImage(decodeAttr(url), type) && !isWeakImageUrl(decodeAttr(url))) {
      candidates.push({ url: decodeAttr(url), w });
    }
  }

  const imgRe = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  while ((m = imgRe.exec(block))) {
    const url = decodeAttr(m[1]);
    if (looksLikeImage(url) && !isWeakImageUrl(url)) candidates.push({ url, w: 0 });
  }

  if (!candidates.length) {
    const fallback =
      attr(block, "enclosure", "url") ||
      attr(block, "media:content", "url") ||
      attr(block, "media:thumbnail", "url");
    return fallback && !isWeakImageUrl(fallback) ? fallback : undefined;
  }

  candidates.sort((a, b) => b.w - a.w);
  return candidates[0]?.url;
}

const TITLE_TAIL_BOILERPLATE =
  /^(breaking news|latest news|breaking news, latest news and videos|latest news and videos|latest news and headlines|news, sports, jobs|top stories|home|editorial|opinion|analysis|video)$/i;

/** Google News prefixes each headline with " - Outlet"; strip it plus section boilerplate. */
export function cleanTitle(raw: string, outlet = ""): string {
  let title = raw.trim();
  for (let pass = 0; pass < 3; pass++) {
    const m = title.match(/^(.*?)\s+[-|\u2013\u2014]\s+([^-|\u2013\u2014]{2,70})$/);
    if (!m) break;
    const head = m[1].trim();
    const tail = m[2].trim().replace(/^[-|\u2013\u2014:]\s*/, "");
    const tailIsOutlet = !!outlet && tail.toLowerCase() === outlet.trim().toLowerCase();
    if (!tailIsOutlet && !TITLE_TAIL_BOILERPLATE.test(tail)) break;
    if (head.length < 20) break;
    title = head;
  }
  return title || raw.trim();
}

export async function fetchRssFeed(feedUrl: string, limit = 10): Promise<RawNewsItem[]> {
  const res = await fetch(feedUrl, {
    headers: {
      "User-Agent":
        "HabariMaliBot/1.0 (+https://habarimali.news; metadata aggregation; attribution briefs only)",
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
      "Accept-Language": "en-KE,en;q=0.9",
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
    const outlet = tag(block, "source");
    const link =
      tag(block, "link") ||
      attr(block, "link", "href") ||
      tag(block, "guid") ||
      tag(block, "id");
    const description = (
      [
        tag(block, "content:encoded"),
        tag(block, "description"),
        tag(block, "summary"),
        tag(block, "content"),
      ]
        .filter(Boolean)
        .sort((a, b) => b.length - a.length)[0] || ""
    ).slice(0, 12000);
    const publishedAt =
      tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || undefined;
    const imageUrl = pickBestImage(block);

    return {
      title: cleanTitle(title, outlet) || "Untitled",
      description: description || undefined,
      url: link,
      imageUrl,
      publishedAt: publishedAt ? new Date(publishedAt).toISOString() : undefined,
      sourceName: channelTitle.slice(0, 80),
      feedUrl,
      externalId: link,
    };
  }).filter((i) => i.title && i.url && i.url.startsWith("http"));
}

export async function fetchManyRssFeeds(feeds: string[], maxTotal = 20): Promise<RawNewsItem[]> {
  const perFeed = Math.max(2, Math.ceil(maxTotal / Math.max(feeds.length, 1)));
  const byFeed: RawNewsItem[][] = [];
  for (const feed of feeds) {
    try {
      const items = await fetchRssFeed(feed, perFeed);
      byFeed.push(items);
    } catch (err) {
      console.warn("[rss]", feed, err instanceof Error ? err.message : err);
    }
  }

  // Round-robin so Kenya/local feeds are not starved by large global feeds
  const interleaved: RawNewsItem[] = [];
  let idx = 0;
  let added = true;
  while (added && interleaved.length < maxTotal) {
    added = false;
    for (const list of byFeed) {
      if (idx < list.length && interleaved.length < maxTotal) {
        interleaved.push(list[idx]!);
        added = true;
      }
    }
    idx += 1;
  }

  const seen = new Set<string>();
  return interleaved.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });
}
