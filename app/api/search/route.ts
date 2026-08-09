import { NextResponse } from "next/server";
import { searchContent } from "@/lib/search";

export async function GET(req: Request) {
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
