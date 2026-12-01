import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { runIngestionPipeline } from "@/lib/news/ingestion";
import { getAdPerformanceReport } from "@/lib/ads/performance";
import { formatUsd } from "@/lib/ads/earnings";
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
  const [published, drafts, review, aiGenerated, sources, jobs, ads] = await Promise.all([
    prisma.article.count({ where: { editorialStatus: "PUBLISHED" } }),
    prisma.article.count({ where: { editorialStatus: "DRAFT" } }),
    prisma.article.count({
      where: { editorialStatus: { in: ["AI_REVIEW", "FACT_CHECK", "EDITOR_REVIEW"] } },
    }),
    prisma.article.count({ where: { aiAssisted: true } }),
    prisma.source.count(),
    prisma.scheduledJob.findMany(),
    getAdPerformanceReport(30),
  ]);

  const cards = [
    { label: "Published", value: published, href: "/admin/articles?status=PUBLISHED" },
    { label: "Drafts", value: drafts, href: "/admin/articles?status=DRAFT" },
    { label: "Needs review", value: review, href: "/admin/queue" },
    { label: "AI-assisted", value: aiGenerated, href: "/admin/articles" },
    { label: "Sources", value: sources, href: "/admin/sources" },
    { label: "Content Studio", value: "→", href: "/admin/studio" },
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="border border-line bg-paper p-4 hover:border-teal">
            <div className="text-xs uppercase tracking-wider text-muted">{c.label}</div>
            <div className="mt-2 text-3xl font-[family-name:var(--font-display)]">{c.value}</div>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between mb-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Ad monitoring</h2>
          <Link href="/admin/ads/earnings" className="text-xs uppercase tracking-wider text-teal-deep">
            Earnings detail
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Impressions</div>
            <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
              {ads.totals.impressions}
            </div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Clicks</div>
            <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
              {ads.totals.clicks}
            </div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">CTR</div>
            <div className="text-2xl font-[family-name:var(--font-display)] mt-1">{ads.totals.ctr}%</div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Est. earnings</div>
            <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
              {formatUsd(ads.totals.revenue)}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">Scheduled jobs</h2>
        <div className="border border-line bg-paper divide-y divide-line">
          {jobs.map((j) => (
            <div key={j.id} className="p-4 flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <div className="font-medium">{j.name}</div>
                <div className="text-xs text-muted">
                  {j.cronExpr} · {j.isEnabled ? "enabled" : "disabled"}
                </div>
              </div>
              <div className="text-xs text-muted text-right">
                <div>{j.lastRunAt ? j.lastRunAt.toISOString() : "never run"}</div>
                <div>{j.lastStatus}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
