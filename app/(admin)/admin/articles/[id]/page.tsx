import Link from "next/link";
import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  approveArticle,
  publishArticle,
  rejectArticle,
  regenerateSocialForArticle,
  runAiAssist,
  sendToEditorReview,
  updateArticleTargeting,
} from "@/app/(admin)/admin/actions";
import { AUDIENCE_SCOPES, GEO_REGIONS, parseJsonStringArray } from "@/lib/geo/regions";

type Props = { params: Promise<{ id: string }> };

export default async function AdminArticleDetailPage({ params }: Props) {
  await requirePermission("articles.read");
  const { id } = await params;
  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: true,
      author: true,
      citations: true,
      reviews: { orderBy: { createdAt: "desc" }, take: 10 },
      aiGenerations: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!article) notFound();

  const safeBody = sanitizeHtml(article.body, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h2", "h3"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel", "class"],
      img: ["src", "alt", "title"],
      "*": ["class"],
    },
  });

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <Link href="/admin/articles" className="text-xs text-muted">
          ← Articles
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-4xl mt-2">{article.title}</h1>
        <p className="text-sm text-muted mt-2">
          {article.editorialStatus} · risk {article.claimRisk} · fact-check {article.factCheckStatus}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <form action={sendToEditorReview.bind(null, article.id)}>
          <button className="border border-line bg-paper px-3 py-1.5">Editor review</button>
        </form>
        <form action={approveArticle.bind(null, article.id)}>
          <button className="border border-line bg-paper px-3 py-1.5">Approve</button>
        </form>
        <form action={publishArticle.bind(null, article.id)}>
          <button className="bg-teal text-paper px-3 py-1.5">Publish</button>
        </form>
        <form action={rejectArticle.bind(null, article.id, "Rejected from CMS")}>
          <button className="border border-line bg-paper px-3 py-1.5">Reject</button>
        </form>
        <form action={runAiAssist.bind(null, article.id, "enrich")}>
          <button className="border border-line bg-paper px-3 py-1.5">Enrich briefing</button>
        </form>
        <form action={runAiAssist.bind(null, article.id, "seo")}>
          <button className="border border-line bg-paper px-3 py-1.5">AI SEO</button>
        </form>
        <form action={runAiAssist.bind(null, article.id, "factcheck")}>
          <button className="border border-line bg-paper px-3 py-1.5">AI fact-check</button>
        </form>
        {article.editorialStatus === "PUBLISHED" && (
          <form action={regenerateSocialForArticle.bind(null, article.id)}>
            <button className="border border-line bg-paper px-3 py-1.5">Regen social drafts</button>
          </form>
        )}
      </div>

      <form
        action={updateArticleTargeting.bind(null, article.id)}
        className="border border-line bg-paper p-5 space-y-3"
      >
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Audience targeting</h2>
        <p className="text-sm text-muted">
          Control who sees this story. Global/International reach everyone; Regional/National/Local
          match the reader&apos;s edition.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-sm">
            Scope
            <select
              name="audienceScope"
              defaultValue={article.audienceScope || "GLOBAL"}
              className="mt-1 w-full border border-line px-3 py-2"
            >
              {AUDIENCE_SCOPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} — {s.help}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Locale label
            <input
              name="localeLabel"
              defaultValue={article.localeLabel || ""}
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="Kenya · East Africa"
            />
          </label>
          <label className="text-sm">
            Countries (ISO)
            <input
              name="targetCountries"
              defaultValue={parseJsonStringArray(article.targetCountriesJson).join(", ")}
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="KE, UG"
            />
          </label>
          <label className="text-sm">
            Regions
            <input
              name="targetRegions"
              defaultValue={parseJsonStringArray(article.targetRegionsJson).join(", ")}
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder={GEO_REGIONS.map((r) => r.slug).slice(0, 4).join(", ")}
            />
          </label>
          <label className="text-sm md:col-span-2">
            Cities (LOCAL)
            <input
              name="targetCities"
              defaultValue={parseJsonStringArray(article.targetCitiesJson).join(", ")}
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
        </div>
        <button className="border border-teal px-3 py-1.5 text-xs uppercase tracking-wider text-teal-deep">
          Save targeting
        </button>
      </form>

      <div className="border border-line bg-paper p-5 prose-article text-base"
        dangerouslySetInnerHTML={{ __html: safeBody }}
      />

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Editorial reviews</h2>
        <ul className="space-y-2 text-sm">
          {article.reviews.map((r) => (
            <li key={r.id} className="border border-line bg-paper p-3">
              {r.stage} · {r.decision}
              {r.comments ? ` — ${r.comments}` : ""}
              <div className="text-xs text-muted">{r.createdAt.toISOString()}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
