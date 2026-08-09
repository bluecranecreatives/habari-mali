import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { approveArticle, publishArticle, rejectArticle } from "@/app/(admin)/admin/actions";

export default async function AdminQueuePage() {
  await requirePermission("editorial.review");
  const queue = await prisma.article.findMany({
    where: {
      editorialStatus: { in: ["AI_REVIEW", "FACT_CHECK", "EDITOR_REVIEW", "APPROVED"] },
    },
    include: { category: true, author: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Editorial queue</h1>
      <p className="text-sm text-muted mb-8">
        Healthcare and high-risk claims require human approval before publish.
      </p>
      <div className="border border-line bg-paper divide-y divide-line">
        {queue.map((a) => (
          <div key={a.id} className="p-4 flex flex-wrap justify-between gap-3">
            <div>
              <Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-teal-deep">
                {a.title}
              </Link>
              <div className="text-xs text-muted mt-1">
                {a.editorialStatus} · {a.category.name} · risk {a.claimRisk}
                {a.category.requireHumanApproval ? " · human approval required" : ""}
              </div>
            </div>
            <div className="flex gap-2 text-xs">
              <form action={approveArticle.bind(null, a.id)}>
                <button className="border border-line px-2 py-1">Approve</button>
              </form>
              <form action={publishArticle.bind(null, a.id)}>
                <button className="bg-teal text-paper px-2 py-1">Publish</button>
              </form>
              <form action={rejectArticle.bind(null, a.id, "Rejected in queue")}>
                <button className="border border-line px-2 py-1">Reject</button>
              </form>
            </div>
          </div>
        ))}
        {!queue.length && <p className="p-6 text-muted text-sm">Queue is clear.</p>}
      </div>
    </div>
  );
}
