import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getSocialConnectorStatus } from "@/lib/social/connectors";
import {
  publishSocialNow,
  runSocialPublishQueue,
  updateSocialStatus,
} from "@/app/(admin)/admin/actions";

export default async function AdminSocialPage() {
  await requirePermission("social.manage");
  const [posts, connector] = await Promise.all([
    prisma.socialPost.findMany({
      include: { article: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    getSocialConnectorStatus(),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Social posts</h1>
          <p className="text-sm text-muted max-w-2xl">
            Platform-specific drafts generated on publish. Approve them here, then they go out via
            the social connector. For brief → preview → post packs, use{" "}
            <Link href="/admin/studio" className="text-teal-deep underline">
              Content Studio
            </Link>
            .
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/studio"
            className="border border-teal bg-teal/10 px-3 py-2 text-xs uppercase tracking-wider text-teal-deep"
          >
            Content Studio
          </Link>
          <form action={runSocialPublishQueue}>
            <button className="border border-line bg-paper px-3 py-2 text-xs uppercase tracking-wider hover:border-teal">
              Run publish queue
            </button>
          </form>
        </div>
      </div>

      <aside className="mb-6 border border-line bg-paper-deep/50 p-4 text-sm">
        <div className="text-xs uppercase tracking-wider text-muted mb-1">Connector</div>
        <p>
          <span className="font-medium">{connector.provider}</span>
          {" · "}
          {connector.configured ? (
            <span className="text-teal-deep">live posting enabled</span>
          ) : (
            <span className="text-muted">CMS-only (no API key)</span>
          )}
        </p>
        <p className="mt-2 text-muted">{connector.hint}</p>
        <p className="mt-2 text-xs text-muted">
          Env: <code>AYRSHARE_API_KEY</code>, optional <code>AYRSHARE_PROFILE_KEY</code>,{" "}
          <code>SOCIAL_PROVIDER=ayrshare</code>. Networks must be linked in the{" "}
          <a
            href="https://www.ayrshare.com/dashboard"
            rel="noopener noreferrer"
            className="text-teal-deep underline"
          >
            Ayrshare dashboard
          </a>
          . WhatsApp captions are drafted for copy/paste (not sent by Ayrshare).
        </p>
      </aside>

      <div className="border border-line bg-paper divide-y divide-line">
        {posts.map((p) => (
          <div key={p.id} className="p-4">
            <div className="text-xs uppercase tracking-wider text-muted">
              {p.platform} · {p.status}
              {p.article ? ` · ${p.article.title}` : ""}
              {p.externalPostId ? ` · id ${p.externalPostId}` : ""}
            </div>
            <pre className="mt-2 whitespace-pre-wrap text-sm font-[family-name:var(--font-body)]">
              {p.content}
            </pre>
            {p.errorMessage && (
              <p className="mt-2 text-xs text-muted">{p.errorMessage}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {p.status !== "APPROVED" && p.status !== "PUBLISHED" && (
                <form action={updateSocialStatus.bind(null, p.id, "APPROVED")}>
                  <button className="border border-line px-2 py-1">Approve</button>
                </form>
              )}
              {p.status !== "REJECTED" && p.status !== "PUBLISHED" && (
                <form action={updateSocialStatus.bind(null, p.id, "REJECTED")}>
                  <button className="border border-line px-2 py-1">Reject</button>
                </form>
              )}
              {(p.status === "PENDING_APPROVAL" ||
                p.status === "APPROVED" ||
                p.status === "FAILED" ||
                (p.status === "PUBLISHED" && p.errorMessage?.includes("CMS only"))) && (
                <form action={publishSocialNow.bind(null, p.id)}>
                  <button className="border border-teal bg-teal/10 px-2 py-1 text-teal-deep">
                    {connector.configured ? "Publish now" : "Mark sent (CMS)"}
                  </button>
                </form>
              )}
            </div>
          </div>
        ))}
        {!posts.length && (
          <p className="p-6 text-sm text-muted">
            No social drafts yet. Publish an article to auto-generate captions for LinkedIn, X,
            Facebook, Instagram, Telegram, and WhatsApp.
          </p>
        )}
      </div>
    </div>
  );
}
