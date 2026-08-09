import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { generateNewsletterDraft } from "@/lib/social/jobs";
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
      <div className="flex items-end justify-between">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Newsletters</h1>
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
            <li key={s.id}>{s.email}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Drafts</h2>
        {drafts.map((d) => (
          <div key={d.id} className="border border-line bg-paper p-4 mb-3">
            <div className="font-medium">{d.subject}</div>
            <div className="text-xs text-muted mt-1">{d.status}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
