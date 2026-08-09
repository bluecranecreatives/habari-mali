import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { runIngestionPipeline } from "@/lib/news/ingestion";
import { revalidatePath } from "next/cache";

async function ingest() {
  "use server";
  await requirePermission("ingest.run");
  await runIngestionPipeline();
  revalidatePath("/admin/sources");
  revalidatePath("/admin/queue");
}

export default async function AdminSourcesPage() {
  await requirePermission("sources.manage");
  const sources = await prisma.source.findMany({
    include: { _count: { select: { articles: true } } },
    orderBy: { name: "asc" },
  });
  const recent = await prisma.sourceArticle.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { source: true },
  });

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Sources & ingestion</h1>
          <p className="text-sm text-muted mt-1">
            Metadata only — original briefs with attribution. No fulltext scraping/republication.
          </p>
        </div>
        <form action={ingest}>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Run ingest
          </button>
        </form>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {sources.map((s) => (
          <div key={s.id} className="border border-line bg-paper p-4">
            <div className="font-medium">{s.name}</div>
            <div className="text-xs text-muted mt-1">
              credibility {s.credibility} · {s.apiProvider} · {s._count.articles} source articles
            </div>
            <div className="text-xs mt-2">{s.isApproved ? "Approved" : "Blocked"}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Recent source articles</h2>
        <div className="border border-line bg-paper divide-y divide-line">
          {recent.map((r) => (
            <div key={r.id} className="p-3 text-sm">
              <div className="font-medium">{r.title}</div>
              <div className="text-xs text-muted">
                {r.source.name} ·{" "}
                <a href={r.url} className="underline" rel="noopener noreferrer">
                  original
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
