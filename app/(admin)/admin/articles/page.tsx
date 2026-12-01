import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { createArticle, publishArticle } from "@/app/(admin)/admin/actions";
import { formatDate } from "@/lib/utils";

type Props = { searchParams: Promise<{ status?: string; ai?: string }> };

export default async function AdminArticlesPage({ searchParams }: Props) {
  await requirePermission("articles.read");
  const sp = await searchParams;
  const articles = await prisma.article.findMany({
    where: {
      ...(sp.status ? { editorialStatus: sp.status } : {}),
      ...(sp.ai === "1" ? { aiAssisted: true } : {}),
    },
    include: { category: true, author: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Articles</h1>
          <p className="text-sm text-muted mt-1">{articles.length} shown</p>
        </div>
        <div className="flex gap-2 text-xs">
          {["", "DRAFT", "PUBLISHED", "EDITOR_REVIEW"].map((s) => (
            <Link
              key={s || "all"}
              href={s ? `/admin/articles?status=${s}` : "/admin/articles"}
              className="border border-line px-2 py-1 bg-paper"
            >
              {s || "All"}
            </Link>
          ))}
        </div>
      </div>

      <form action={createArticle} className="border border-line bg-paper p-5 grid gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">New article</h2>
        <input name="title" required placeholder="Title" className="border border-line px-3 py-2" />
        <input name="subtitle" placeholder="Subtitle / deck" className="border border-line px-3 py-2" />
        <select name="categoryId" required className="border border-line px-3 py-2">
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-sm">
            Audience targeting
            <select name="audienceScope" defaultValue="GLOBAL" className="mt-1 w-full border border-line px-3 py-2">
              <option value="GLOBAL">Global — everyone</option>
              <option value="INTERNATIONAL">International desk</option>
              <option value="REGIONAL">Regional</option>
              <option value="NATIONAL">National</option>
              <option value="LOCAL">Local</option>
            </select>
          </label>
          <label className="text-sm">
            Locale label
            <input
              name="localeLabel"
              placeholder="e.g. Kenya · East Africa"
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Countries (ISO, comma-separated)
            <input
              name="targetCountries"
              placeholder="KE, UG, TZ"
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Regions (slugs)
            <input
              name="targetRegions"
              placeholder="east-africa, eu"
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Cities (optional, for LOCAL)
            <input
              name="targetCities"
              placeholder="Nairobi, Mombasa"
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
        </div>
        <textarea
          name="body"
          required
          rows={8}
          placeholder="Body (HTML paragraphs allowed)"
          className="border border-line px-3 py-2 font-mono text-sm"
        />
        <button className="justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
          Save draft
        </button>
      </form>

      <div className="border border-line bg-paper divide-y divide-line">
        {articles.map((a) => (
          <div key={a.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-teal-deep">
                {a.title}
              </Link>
              <div className="text-xs text-muted mt-1">
                {a.editorialStatus} · {a.category.name} · {a.author.name} · {formatDate(a.updatedAt)}
                {a.aiAssisted ? " · AI" : ""}
              </div>
            </div>
            <div className="flex gap-2 text-xs">
              {a.editorialStatus !== "PUBLISHED" && (
                <form action={publishArticle.bind(null, a.id)}>
                  <button className="border border-line px-2 py-1">Publish</button>
                </form>
              )}
              <Link href={`/article/${a.slug}`} className="border border-line px-2 py-1">
                View
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
