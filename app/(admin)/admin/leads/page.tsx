import { revalidatePath } from "next/cache";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

async function markContacted(formData: FormData) {
  "use server";
  await requirePermission("admin.access");
  const id = String(formData.get("id") || "");
  if (id) {
    await prisma.lead.update({ where: { id }, data: { status: "CONTACTED" } });
  }
  revalidatePath("/admin/leads");
}

export default async function AdminLeadsPage() {
  await requirePermission("admin.access");
  const [leads, open, total] = await Promise.all([
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count(),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Leads</h1>
          <p className="text-sm text-muted mt-1">
            {open} new · {total} total · latest 100 shown
          </p>
        </div>
        <Link href="/business-enquiry" className="text-xs uppercase tracking-wider text-teal-deep">
          Open enquiry form
        </Link>
      </div>

      {leads.length === 0 ? (
        <div className="border border-line bg-paper p-6 text-sm text-muted">
          No enquiries yet. The business and advertising forms write here.
        </div>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <article key={lead.id} className="border border-line bg-paper p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[0.6rem] uppercase tracking-[0.14em] px-2 py-0.5 border ${
                        lead.status === "NEW"
                          ? "border-accent text-accent"
                          : "border-line text-muted"
                      }`}
                    >
                      {lead.status}
                    </span>
                    <span className="text-[0.6rem] uppercase tracking-[0.14em] text-muted">
                      {lead.kind}
                    </span>
                    {lead.intent && (
                      <span className="text-[0.6rem] uppercase tracking-[0.14em] text-muted">
                        {lead.intent}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl">
                    {lead.name}
                    {lead.company ? <span className="text-muted"> · {lead.company}</span> : null}
                  </h2>
                  <div className="mt-1 text-sm text-muted">
                    <a href={`mailto:${lead.email}`} className="underline">
                      {lead.email}
                    </a>
                    {lead.phone ? (
                      <>
                        {" · "}
                        <a href={`tel:${lead.phone}`} className="underline">
                          {lead.phone}
                        </a>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="text-right text-xs text-muted">
                  <div>{lead.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</div>
                  <div className="mt-1">
                    consent {lead.consent ? "given" : "missing"}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <span className="text-muted">Location:</span> {lead.location || "—"}
                </div>
                <div>
                  <span className="text-muted">Budget:</span> {lead.budget || "—"}
                </div>
                <div>
                  <span className="text-muted">Source:</span>{" "}
                  {lead.sourcePath ? (
                    <Link href={lead.sourcePath} className="underline">
                      {lead.sourceTitle || lead.sourcePath}
                    </Link>
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              {lead.message && (
                <p className="mt-3 text-sm leading-relaxed border-l-2 border-line pl-3">
                  {lead.message}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                <a href={`mailto:${lead.email}`} className="uppercase tracking-wider text-teal-deep">
                  Reply by email
                </a>
                {lead.status === "NEW" && (
                  <form action={markContacted}>
                    <input type="hidden" name="id" value={lead.id} />
                    <button className="uppercase tracking-wider text-muted hover:text-ink">
                      Mark contacted
                    </button>
                  </form>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
