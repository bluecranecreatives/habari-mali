import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getNewsApiConfig, maskSecret, DEFAULT_RSS_FEEDS } from "@/lib/news/config";
import { saveNewsApiControls, runIngestNow } from "@/app/(admin)/admin/actions";
import { SubmitButton } from "@/components/admin/submit-button";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminSourcesPage({ searchParams }: Props) {
  await requirePermission("sources.manage");
  const sp = await searchParams;
  const config = await getNewsApiConfig();
  const ingestJob = await prisma.scheduledJob.findUnique({ where: { name: "ingest" } });
  const sources = await prisma.source.findMany({
    include: { _count: { select: { articles: true } } },
    orderBy: { name: "asc" },
  });
  const recent = await prisma.sourceArticle.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { source: true },
  });
  const queueCount = await prisma.article.count({
    where: {
      editorialStatus: { in: ["AI_REVIEW", "FACT_CHECK", "EDITOR_REVIEW", "APPROVED", "DRAFT"] },
    },
  });
  const recentDrafts = await prisma.article.findMany({
    where: { aiAssisted: true },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { category: true },
  });
  const sourceArticleCount = await prisma.sourceArticle.count();

  const saved = sp.saved === "1";
  const ingestOk = sp.ingest === "1";
  const ingestError = sp.ingest === "error";
  const imported = Number(sp.imported || 0);
  const drafts = Number(sp.drafts || 0);
  const fetched = Number(sp.fetched || 0);
  const skipped = sp.skipped === "1";
  const message = typeof sp.message === "string" ? sp.message : "";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">APIs & ingestion</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Ingest pulls headlines/metadata and creates <strong>editorial drafts</strong> for review.
            They appear in <Link href="/admin/queue" className="underline text-teal-deep">Needs review</Link>{" "}
            — not on the public homepage until an editor publishes them.
          </p>
        </div>
        <form action={runIngestNow}>
          <SubmitButton
            pendingLabel="Ingesting…"
            className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider"
          >
            Run ingest now
          </SubmitButton>
        </form>
      </div>

      {(saved || ingestOk || ingestError) && (
        <div
          className={`border p-4 text-sm ${
            ingestError
              ? "border-danger bg-paper text-danger"
              : "border-teal bg-paper text-ink"
          }`}
        >
          {saved && <p className="font-medium">API settings saved.</p>}
          {ingestError && (
            <p className="font-medium">Ingest failed: {message || "Unknown error"}</p>
          )}
          {ingestOk && !skipped && (
            <div className="space-y-1">
              <p className="font-medium">
                Ingest complete ({String(sp.provider || config.provider)})
              </p>
              <p>
                Fetched {fetched} · new source items {imported} · AI drafts created {drafts}
              </p>
              {imported === 0 && drafts === 0 && (
                <p className="text-muted">
                  No new items (already ingested or duplicates). Open the queue to review existing drafts.
                </p>
              )}
              <p>
                <Link href="/admin/queue" className="underline text-teal-deep font-medium">
                  Open editorial queue ({queueCount} waiting)
                </Link>
              </p>
            </div>
          )}
          {ingestOk && skipped && (
            <p className="font-medium">
              Ingest skipped: {String(sp.reason || "disabled or blocked by settings")}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">In queue</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-1">{queueCount}</div>
          <Link href="/admin/queue" className="text-xs text-teal-deep underline">
            Review & publish
          </Link>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Source items</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-1">{sourceArticleCount}</div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Last ingest</div>
          <div className="text-sm mt-2 break-all">{ingestJob?.lastStatus || "never"}</div>
          <div className="text-xs text-muted mt-1">
            {ingestJob?.lastRunAt ? ingestJob.lastRunAt.toISOString() : "—"}
          </div>
        </div>
      </div>

      <form action={saveNewsApiControls} className="border border-line bg-paper p-5 grid gap-4 md:grid-cols-2">
        <h2 className="md:col-span-2 font-[family-name:var(--font-display)] text-2xl">
          News API controls
        </h2>

        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" name="enabled" defaultChecked={config.enabled} />
          Automatic ingestion enabled
        </label>

        <label className="text-sm">
          Provider
          <select name="provider" defaultValue={config.provider} className="mt-1 w-full border border-line px-3 py-2">
            <option value="rss">Curated Markets RSS (free, no key)</option>
            <option value="guardian">The Guardian Open Platform (free key)</option>
            <option value="newsapi">NewsAPI (dev key)</option>
            <option value="stub">Stub (local testing only)</option>
          </select>
        </label>

        <label className="text-sm">
          Search / topic query
          <input
            name="query"
            defaultValue={config.query}
            className="mt-1 w-full border border-line px-3 py-2"
          />
        </label>

        <label className="text-sm">
          Max articles per run
          <input
            type="number"
            min={1}
            max={50}
            name="maxArticles"
            defaultValue={config.maxArticles}
            className="mt-1 w-full border border-line px-3 py-2"
          />
        </label>

        <label className="text-sm">
          Minimum source credibility
          <input
            type="number"
            min={0}
            max={100}
            name="minCredibility"
            defaultValue={config.minCredibility}
            className="mt-1 w-full border border-line px-3 py-2"
          />
        </label>

        <label className="text-sm">
          Guardian API key
          <input
            name="guardianApiKey"
            defaultValue={maskSecret(config.guardianApiKey)}
            placeholder="Get free key at open-platform.theguardian.com"
            className="mt-1 w-full border border-line px-3 py-2 font-mono text-xs"
          />
        </label>

        <label className="text-sm">
          NewsAPI key
          <input
            name="newsApiKey"
            defaultValue={maskSecret(config.newsApiKey)}
            placeholder="Optional — newsapi.org"
            className="mt-1 w-full border border-line px-3 py-2 font-mono text-xs"
          />
        </label>

        <label className="md:col-span-2 text-sm">
          RSS feeds (one URL per line)
          <textarea
            name="rssFeeds"
            rows={6}
            defaultValue={(config.rssFeeds.length ? config.rssFeeds : DEFAULT_RSS_FEEDS).join("\n")}
            className="mt-1 w-full border border-line px-3 py-2 font-mono text-xs"
          />
        </label>

        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" name="autoDraft" defaultChecked={config.autoDraft} />
          Auto-create AI editorial drafts from ingested items (still subject to investment approval gates)
        </label>

        <div className="md:col-span-2 text-xs text-muted">
          Active provider: <strong>{config.provider}</strong> · key configured:{" "}
          {config.provider === "guardian"
            ? config.guardianApiKey
              ? "yes"
              : "no"
            : config.provider === "newsapi"
              ? config.newsApiKey
                ? "yes"
                : "no"
              : "n/a"}{" "}
          · cron {ingestJob?.cronExpr || "unset"} · {ingestJob?.isEnabled ? "enabled" : "disabled"}
        </div>

        <SubmitButton
          pendingLabel="Saving…"
          className="justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider"
        >
          Save API controls
        </SubmitButton>
      </form>

      <section>
        <div className="flex items-end justify-between mb-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Latest AI drafts</h2>
          <Link href="/admin/queue" className="text-xs uppercase tracking-wider text-teal-deep">
            Open queue
          </Link>
        </div>
        <div className="border border-line bg-paper divide-y divide-line">
          {recentDrafts.map((a) => (
            <div key={a.id} className="p-3 flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-teal-deep">
                  {a.title}
                </Link>
                <div className="text-xs text-muted mt-1">
                  {a.editorialStatus} · {a.category.name}
                </div>
              </div>
              <Link href="/admin/queue" className="text-xs underline self-center">
                Review
              </Link>
            </div>
          ))}
          {!recentDrafts.length && (
            <p className="p-4 text-sm text-muted">No AI drafts yet. Click Run ingest now.</p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          {!recent.length && <p className="p-4 text-sm text-muted">No ingested items yet. Run ingest.</p>}
        </div>
      </section>
    </div>
  );
}
