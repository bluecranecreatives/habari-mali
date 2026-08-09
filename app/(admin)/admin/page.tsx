import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { runIngestionPipeline } from "@/lib/news/ingestion";
import { revalidatePath } from "next/cache";

async function triggerIngest() {
  "use server";
  await requirePermission("ingest.run");
  await runIngestionPipeline();
  revalidatePath("/admin");
  revalidatePath("/admin/queue");
}

export default async function AdminDashboard() {
  await requirePermission("admin.access");
  const [published, drafts, review, aiGenerated, sources, jobs] = await Promise.all([
    prisma.article.count({ where: { editorialStatus: "PUBLISHED" } }),
    prisma.article.count({ where: { editorialStatus: "DRAFT" } }),
    prisma.article.count({
      where: { editorialStatus: { in: ["AI_REVIEW", "FACT_CHECK", "EDITOR_REVIEW"] } },
    }),
    prisma.article.count({ where: { aiAssisted: true } }),
    prisma.source.count(),
    prisma.scheduledJob.findMany(),
  ]);

  const cards = [
    { label: "Published", value: published, href: "/admin/articles?status=PUBLISHED" },
    { label: "Drafts", value: drafts, href: "/admin/articles?status=DRAFT" },
    { label: "Needs review", value: review, href: "/admin/queue" },
    { label: "AI-assisted", value: aiGenerated, href: "/admin/articles?ai=1" },
    { label: "Sources", value: sources, href: "/admin/sources" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Dashboard</h1>
          <p className="text-sm text-muted mt-1">Editorial operations overview</p>
        </div>
        <form action={triggerIngest}>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Run ingestion
          </button>
        </form>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="border border-line bg-paper p-4 hover:border-teal">
            <div className="text-xs uppercase tracking-wider text-muted">{c.label}</div>
            <div className="mt-2 text-3xl font-[family-name:var(--font-display)]">{c.value}</div>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">Scheduled jobs</h2>
        <div className="border border-line bg-paper divide-y divide-line">
          {jobs.map((j) => (
            <div key={j.id} className="p-4 flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <div className="font-medium">{j.name}</div>
                <div className="text-xs text-muted">{j.cronExpr} · {j.isEnabled ? "enabled" : "disabled"}</div>
              </div>
              <div className="text-xs text-muted text-right">
                <div>{j.lastRunAt ? j.lastRunAt.toISOString() : "never run"}</div>
                <div>{j.lastStatus}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!process.env.NEWS_API_KEY && (
        <p className="mt-6 text-xs text-accent border border-line p-3 bg-paper">
          NEWS_API_KEY is not configured — ingestion uses the stub feed. AI_PROVIDER=
          {process.env.AI_PROVIDER || "stub"}.
        </p>
      )}
    </div>
  );
}
