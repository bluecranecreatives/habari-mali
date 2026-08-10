import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  approveArticle,
  publishArticle,
  rejectArticle,
  regenerateSocialForArticle,
  runAiAssist,
  sendToEditorReview,
} from "@/app/(admin)/admin/actions";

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

      <div className="border border-line bg-paper p-5 prose-article text-base"
        dangerouslySetInnerHTML={{ __html: article.body }}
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
