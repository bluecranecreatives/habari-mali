import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { saveSetting } from "@/app/(admin)/admin/actions";

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Settings</h1>
        <p className="text-sm text-muted mt-1">
          Autopost rules, tone, and category approval defaults.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Autopost / AI</h2>
        {settings.map((s) => (
          <form key={s.id} action={saveSetting.bind(null, s.key)} className="flex gap-2 items-center">
            <label className="w-56 text-sm">{s.key}</label>
            <input
              name="value"
              defaultValue={s.value}
              className="flex-1 border border-line px-3 py-2 text-sm"
            />
            <button className="border border-line px-3 py-2 text-xs">Save</button>
          </form>
        ))}
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Categories</h2>
        <div className="border border-line bg-paper divide-y divide-line text-sm">
          {categories.map((c) => (
            <div key={c.id} className="p-3 flex flex-wrap justify-between gap-2">
              <span>{c.name}</span>
              <span className="text-xs text-muted">
                human approval {c.requireHumanApproval ? "yes" : "no"} · auto-publish{" "}
                {c.allowAutoPublish ? "yes" : "no"} · healthcare {c.isHealthcare ? "yes" : "no"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="text-xs text-muted border border-line p-4 bg-paper">
        <div>AI_PROVIDER={process.env.AI_PROVIDER || "stub"}</div>
        <div>OPENAI configured: {process.env.OPENAI_API_KEY ? "yes" : "no"}</div>
        <div>NEWS_API configured: {process.env.NEWS_API_KEY ? "yes" : "no"}</div>
        <div>RESEND configured: {process.env.RESEND_API_KEY ? "yes" : "no"}</div>
      </section>
    </div>
  );
}
