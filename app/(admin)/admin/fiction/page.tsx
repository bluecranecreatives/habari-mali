import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { listAIProviderOptions } from "@/lib/ai";
import { getSocialConnectorStatus } from "@/lib/social/connectors";
import { createAiFictionAction } from "@/app/(admin)/admin/actions";
import { FICTION_GUIDELINES } from "@/lib/ai/fiction-guidelines";

export default async function AdminFictionStudioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(["ai.run", "articles.write"]);
  const sp = await searchParams;

  const [series, recent, aiOptions, social] = await Promise.all([
    prisma.series.findMany({
      where: { isFiction: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { articles: true } } },
    }),
    prisma.article.findMany({
      where: { isFiction: true },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { series: true },
    }),
    listAIProviderOptions(),
    getSocialConnectorStatus(),
  ]);

  return (
    <div className="space-y-10 max-w-3xl">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">AI Fiction Studio</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          One button: AI writes a catchy, guideline-safe fiction episode (curiosity-gap headline,
          cold open, cliffhanger). Choose <strong>review</strong> before it goes live, or{" "}
          <strong>automatic</strong> publish. Optionally draft or auto-post social.
        </p>
        <p className="text-xs text-muted mt-2">
          Social: <strong>{social.provider}</strong>
          {social.configured ? " · live" : " · CMS-only until Ayrshare is configured"} · AI via{" "}
          <Link href="/admin/integrations" className="text-teal-deep underline">
            Integrations
          </Link>
        </p>
      </div>

      {sp.fiction === "auto" && (
        <p className="border border-teal bg-teal/10 px-4 py-3 text-sm">Published automatically.</p>
      )}

      <section className="border border-line bg-paper p-5 space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Create &amp; post with AI</h2>
        <form action={createAiFictionAction} className="space-y-4">
          <label className="block text-sm">
            Creative brief (what should happen in this episode?)
            <textarea
              name="brief"
              required
              rows={5}
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="Example: Amina finds the diplomatic Prado again — but this time Mwangi is in the back seat with a second vial and a deadline before dawn. Raise stakes, end on a roof chase hook."
            />
          </label>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm">
              Continue series
              <select name="seriesId" className="mt-1 w-full border border-line px-3 py-2" defaultValue="">
                <option value="">New series…</option>
                {series.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s._count.articles} eps)
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              New series title (if not continuing)
              <input
                name="newSeriesTitle"
                className="mt-1 w-full border border-line px-3 py-2"
                placeholder="e.g. Night Shift: Mombasa"
              />
            </label>
          </div>

          <fieldset className="border border-line p-4 space-y-3">
            <legend className="text-xs uppercase tracking-wider px-1">Publish mode</legend>
            <label className="flex gap-2 text-sm items-start">
              <input type="radio" name="publishMode" value="review" defaultChecked className="mt-1" />
              <span>
                <strong>Review first</strong> — save to Needs review / article CMS. You approve, then
                publish.
              </span>
            </label>
            <label className="flex gap-2 text-sm items-start">
              <input type="radio" name="publishMode" value="automatic" className="mt-1" />
              <span>
                <strong>Automatic</strong> — publish to Blog &amp; Fiction immediately (still labeled
                Fiction; guidelines enforced in the prompt).
              </span>
            </label>
          </fieldset>

          <fieldset className="border border-line p-4 space-y-3">
            <legend className="text-xs uppercase tracking-wider px-1">Social posting</legend>
            <label className="flex gap-2 text-sm items-start">
              <input type="radio" name="socialMode" value="off" defaultChecked className="mt-1" />
              <span>
                <strong>Site only</strong> — no social draft
              </span>
            </label>
            <label className="flex gap-2 text-sm items-start">
              <input type="radio" name="socialMode" value="review" className="mt-1" />
              <span>
                <strong>Draft social for review</strong> — opens Content Studio to approve &amp; post
              </span>
            </label>
            <label className="flex gap-2 text-sm items-start">
              <input type="radio" name="socialMode" value="automatic" className="mt-1" />
              <span>
                <strong>Auto-post social</strong> — only when publish mode is Automatic (needs Ayrshare
                for live networks)
              </span>
            </label>
          </fieldset>

          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm">
              AI provider
              <select name="aiSlug" className="mt-1 w-full border border-line px-3 py-2" defaultValue="auto">
                {aiOptions.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Cover image
              <select name="imageMode" className="mt-1 w-full border border-line px-3 py-2" defaultValue="opensource">
                <option value="opensource">Open source / Unsplash</option>
                <option value="ai">AI image (DALL·E if keyed)</option>
                <option value="none">None</option>
              </select>
            </label>
            <label className="text-sm">
              Tone
              <input
                name="tone"
                className="mt-1 w-full border border-line px-3 py-2"
                placeholder="tense, addictive thriller"
                defaultValue="tense, addictive, international thriller"
              />
            </label>
          </div>

          <button
            type="submit"
            className="bg-accent text-paper px-5 py-3 text-xs uppercase tracking-wider hover:bg-teal-deep transition-colors"
          >
            AI create episode →
          </button>
        </form>
      </section>

      <details className="border border-line bg-paper-deep/40 p-4 text-sm">
        <summary className="cursor-pointer font-medium">Guided guidelines (sent to AI every run)</summary>
        <pre className="mt-3 whitespace-pre-wrap text-xs text-muted leading-relaxed font-[family-name:var(--font-body)]">
          {FICTION_GUIDELINES}
        </pre>
      </details>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Recent fiction</h2>
        <ul className="space-y-2 text-sm">
          {recent.map((a) => (
            <li key={a.id} className="border border-line bg-paper px-3 py-2 flex flex-wrap gap-2 justify-between">
              <span>
                <span className="text-accent text-[0.65rem] uppercase tracking-wider mr-2">
                  {a.editorialStatus}
                </span>
                {a.series?.title ? `${a.series.title} · ` : ""}
                {a.title}
              </span>
              <span className="flex gap-3 text-xs">
                <Link href={`/admin/articles/${a.id}`} className="text-teal-deep underline">
                  CMS
                </Link>
                {a.editorialStatus === "PUBLISHED" ? (
                  <Link href={`/article/${a.slug}`} className="text-teal-deep underline">
                    View
                  </Link>
                ) : null}
              </span>
            </li>
          ))}
          {!recent.length && <li className="text-muted">No fiction yet — generate one above.</li>}
        </ul>
      </section>
    </div>
  );
}
