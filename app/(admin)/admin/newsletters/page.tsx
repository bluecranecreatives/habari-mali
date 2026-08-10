import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { generateNewsletterDraft } from "@/lib/social/jobs";
import { sendNewsletterDraftAction } from "@/app/(admin)/admin/actions";
import { revalidatePath } from "next/cache";

async function draft() {
  "use server";
  await requirePermission("newsletter.manage");
  await generateNewsletterDraft();
  revalidatePath("/admin/newsletters");
}

export default async function AdminNewslettersPage() {
  await requirePermission("newsletter.manage");
  const [lists, subscribers, drafts] = await Promise.all([
    prisma.newsletter.findMany(),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.newsletterDraft.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Newsletters</h1>
          <p className="text-sm text-muted mt-1">
            Generate an AI draft, review, then send to confirmed subscribers via Resend (or email
            stub).
          </p>
        </div>
        <form action={draft}>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Generate AI draft
          </button>
        </form>
      </div>
      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Lists</h2>
        <ul className="space-y-2">
          {lists.map((n) => (
            <li key={n.id} className="border border-line bg-paper p-3 text-sm">
              {n.name} · {n.frequency}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">
          Subscribers ({subscribers.length})
        </h2>
        <ul className="text-sm space-y-1">
          {subscribers.map((s) => (
            <li key={s.id}>
              {s.email}
              {!s.isConfirmed ? " · unconfirmed" : ""}
            </li>
          ))}
          {!subscribers.length && (
            <li className="text-muted">No subscribers yet — public /newsletter form collects them.</li>
          )}
        </ul>
      </section>
      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Drafts</h2>
        {drafts.map((d) => (
          <div key={d.id} className="border border-line bg-paper p-4 mb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-medium">{d.subject}</div>
                <div className="text-xs text-muted mt-1 uppercase tracking-wider">{d.status}</div>
              </div>
              {d.status !== "sent" && (
                <form action={sendNewsletterDraftAction.bind(null, d.id)}>
                  <button className="border border-teal px-3 py-1.5 text-xs uppercase tracking-wider text-teal-deep">
                    Send to subscribers
                  </button>
                </form>
              )}
            </div>
            <div
              className="prose-article mt-3 text-sm max-h-48 overflow-auto border-t border-line pt-3"
              dangerouslySetInnerHTML={{ __html: d.bodyHtml }}
            />
          </div>
        ))}
        {!drafts.length && <p className="text-sm text-muted">No drafts yet.</p>}
      </section>
    </div>
  );
}
