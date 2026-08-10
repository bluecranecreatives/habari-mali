import { NextResponse } from "next/server";
import { searchContent } from "@/lib/search";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

export async function GET(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`search:${ip}`, { limit: 60, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const results = await searchContent({
    q,
    category: searchParams.get("category") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    take: 15,
  });
  return NextResponse.json({
    articles: results.articles.map((a) => ({
      title: a.title,
      slug: a.slug,
      category: a.category.name,
    })),
    authors: results.authors.map((a) => ({ name: a.name, slug: a.slug })),
    tags: results.tags.map((t) => ({ name: t.name, slug: t.slug })),
    categories: results.categories.map((c) => ({ name: c.name, slug: c.slug })),
  });
}
