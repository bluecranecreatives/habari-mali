import { searchContent } from "@/lib/search";
import { ArticleCard } from "@/components/editorial/article-card";
import Link from "next/link";
import { AnalyticsBeacon } from "@/components/analytics/beacon";

export const metadata = { title: "Search" };

type Props = {
  searchParams: Promise<{ q?: string; category?: string; from?: string; to?: string }>;
};

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = sp.q || "";
  const results = q
    ? await searchContent({
        q,
        category: sp.category,
        from: sp.from,
        to: sp.to,
      })
    : { articles: [], authors: [], categories: [], tags: [] };

  const categories = await (await import("@/lib/db")).prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true },
  });

  return (
    <div className="container-site py-10">
      <AnalyticsBeacon path="/search" />
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Search</h1>
      <form className="mt-6 grid gap-3 md:grid-cols-4" action="/search" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search articles, authors, topics…"
          className="md:col-span-2 border border-line bg-paper px-3 py-2"
        />
        <select name="category" defaultValue={sp.category || ""} className="border border-line bg-paper px-3 py-2">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">Search</button>
        <input type="date" name="from" defaultValue={sp.from || ""} className="border border-line bg-paper px-3 py-2" />
        <input type="date" name="to" defaultValue={sp.to || ""} className="border border-line bg-paper px-3 py-2" />
      </form>

      {q && (
        <div className="mt-10 space-y-10">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">
              Articles ({results.articles.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {results.articles.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </section>
          {results.authors.length > 0 && (
            <section>
              <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Authors</h2>
              <ul className="space-y-2">
                {results.authors.map((a) => (
                  <li key={a.id}>
                    <Link href={`/author/${a.slug}`} className="text-teal-deep underline">
                      {a.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {results.tags.length > 0 && (
            <section>
              <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Topics</h2>
              <div className="flex flex-wrap gap-2">
                {results.tags.map((t) => (
                  <Link key={t.id} href={`/topic/${t.slug}`} className="border border-line px-2 py-1 text-sm">
                    {t.name}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
