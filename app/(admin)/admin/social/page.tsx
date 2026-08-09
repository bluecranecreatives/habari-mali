import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { updateSocialStatus } from "@/app/(admin)/admin/actions";

export default async function AdminSocialPage() {
  await requirePermission("social.manage");
  const posts = await prisma.socialPost.findMany({
    include: { article: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Social posts</h1>
      <p className="text-sm text-muted mb-6">
        Platform-specific drafts generated on publish. Approve before connectors send.
      </p>
      <div className="border border-line bg-paper divide-y divide-line">
        {posts.map((p) => (
          <div key={p.id} className="p-4">
            <div className="text-xs uppercase tracking-wider text-muted">
              {p.platform} · {p.status}
              {p.article ? ` · ${p.article.title}` : ""}
            </div>
            <pre className="mt-2 whitespace-pre-wrap text-sm font-[family-name:var(--font-body)]">
              {p.content}
            </pre>
            <div className="mt-3 flex gap-2 text-xs">
              <form action={updateSocialStatus.bind(null, p.id, "APPROVED")}>
                <button className="border border-line px-2 py-1">Approve</button>
              </form>
              <form action={updateSocialStatus.bind(null, p.id, "REJECTED")}>
                <button className="border border-line px-2 py-1">Reject</button>
              </form>
            </div>
          </div>
        ))}
        {!posts.length && <p className="p-6 text-sm text-muted">No social drafts yet.</p>}
      </div>
    </div>
  );
}
