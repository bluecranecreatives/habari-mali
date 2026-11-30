/**
 * Pull real article text for a wire link so briefs are built from the story,
 * not the 150-character RSS teaser. Publisher pages need a browser UA and a
 * patient retry: several major desks answer 429 to datacenter IPs. Google News
 * links are wrappers and must be resolved to the publisher first.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const SKIP_P =
  /cookie|newsletter sign|subscribe now|advertisement|all rights reserved|enable javascript|^(sign up|subscribe|read more|follow us|share this|image|photo|getty|afp|reuters file)/i;

function decodeEntities(s: string) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

function stripTags(h: string) {
  return h
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractArticleText(html: string) {
  const lds = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of lds) {
    try {
      const data = JSON.parse(m[1]);
      for (const d of Array.isArray(data) ? data : [data]) {
        const body = d && typeof d === "object" ? d.articleBody : null;
        if (typeof body === "string" && stripTags(body).length > 500) return stripTags(body);
      }
    } catch {}
  }
  const ps = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => stripTags(decodeEntities(m[1])))
    .filter((t) => t.length >= 60 && !SKIP_P.test(t));
  return ps.join(" ").slice(0, 12000);
}

async function getOnce(url: string) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, {
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: c.signal,
    });
    return { status: r.status, html: await r.text() };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function resolveGoogleNews(url: string): Promise<string> {
  if (!/news\.google\.com/.test(url)) return url;
  let page = await getOnce(url);
  if (page && page.status === 429) {
    await new Promise((r) => setTimeout(r, 15000));
    page = await getOnce(url);
  }
  if (!page) return url;
  const sg = page.html.match(/data-n-a-sg="([^"]+)"/);
  const ts = page.html.match(/data-n-a-ts="([^"]+)"/);
  const id = url.split("/articles/")[1]?.split("?")[0];
  if (!sg || !ts || !id) return url;
  const inner = JSON.stringify([
    "garturlreq",
    [["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1],
     "X", "X", 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0],
    id,
    Number(ts[1]),
    sg[1],
  ]);
  const freq = JSON.stringify([[["Fbv4je", inner, null, "generic"]]]);
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
        "user-agent": UA,
      },
      body: "f.req=" + encodeURIComponent(freq),
      signal: c.signal,
    });
    if (r.status !== 200) return url;
    const body = await r.text();
    const i = body.indexOf("https");
    if (i < 0) return url;
    const chunk = body.slice(i, i + 400);
    const end = chunk.search(/["\\\s]/);
    const raw = (end > 0 ? chunk.slice(0, end) : chunk).replace(/\\\//g, "/").replace(/\\\\/g, "\\");
    return /^https?:\/\/[^"\\\s]+$/.test(raw) ? raw : url;
  } catch {
    return url;
  } finally {
    clearTimeout(timer);
  }
}

function markdownToText(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, " ")
    .replace(/^\s*[-*]\s+/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function readWithJina(url: string): Promise<string | null> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 30000);
  try {
    const r = await fetch(`https://r.jina.ai/${url}`, {
      headers: { "user-agent": UA, accept: "text/plain" },
      signal: c.signal,
    });
    if (r.status < 200 || r.status >= 300) return null;
    const body = await r.text();
    const idx = body.indexOf("Markdown Content:");
    const text = markdownToText(idx >= 0 ? body.slice(idx + 17) : body).slice(0, 12000);
    return text.length >= 500 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function fetchArticleText(url: string): Promise<string | null> {
  if (!/^https?:/i.test(url)) return null;
  const target = await resolveGoogleNews(url);
  const sameTarget = target === url;
  const res = await getOnce(target);
  if (res && res.status >= 200 && res.status < 300) {
    const text = extractArticleText(res.html);
    if (text.length >= 500) return text;
  }
  // Publisher bot-walls (429/403) still serve the page to a reader proxy
  if (!sameTarget || !res || res.status === 429 || res.status === 403) {
    const viaReader = await readWithJina(target);
    if (viaReader) return viaReader;
  }
  return null;
}
