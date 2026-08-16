import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { saveSetting, updateJobSchedule } from "@/app/(admin)/admin/actions";

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  const jobs = await prisma.scheduledJob.findMany({ orderBy: { name: "asc" } });

  // Ensure core timing settings exist for the form
  const ensuredKeys = [
    ["ads.enabled", "true"],
    ["autopost.maxDaily", "12"],
    ["autopost.minCredibility", "60"],
    ["editorial.defaultTone", "precise, international, non-sensational"],
  ] as const;
  for (const [key, value] of ensuredKeys) {
    if (!settings.find((s) => s.key === key)) {
      await prisma.setting.upsert({
        where: { key },
        update: {},
        create: { key, value },
      });
    }
  }
  const freshSettings = await prisma.setting.findMany({ orderBy: { key: "asc" } });

  const googleVerification =
    freshSettings.find((s) => s.key === "seo.googleSiteVerification")?.value || "";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Settings</h1>
        <p className="text-sm text-muted mt-1">
          Autopost limits, ads master switch, AI tone, and job timing (cron).
        </p>
      </div>

      <section className="border border-line bg-paper p-5 space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Google Search</h2>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Google will not list a new domain until the site is verified in Search Console and the
          sitemap is submitted. That is a Google account step — the site is already crawlable.
        </p>
        <ol className="text-sm list-decimal pl-5 space-y-2 max-w-2xl">
          <li>
            Open{" "}
            <a
              className="underline"
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noreferrer"
            >
              Google Search Console
            </a>{" "}
            and add a <strong>Domain</strong> property for <code>habarimali.com</code>.
          </li>
          <li>
            Verify with a DNS TXT record at Cloudflare (recommended). Or use the HTML tag method
            and paste only the token (the <code>content=&quot;…&quot;</code> value) below.
          </li>
          <li>
            After verification: Sitemaps → add{" "}
            <code>https://habarimali.com/sitemap.xml</code> and{" "}
            <code>https://habarimali.com/news-sitemap.xml</code>.
          </li>
          <li>
            Use URL Inspection on the homepage and Request indexing. First results often take a few
            days.
          </li>
        </ol>
        <form
          action={saveSetting.bind(null, "seo.googleSiteVerification")}
          className="flex flex-col sm:flex-row gap-2 sm:items-center"
        >
          <label className="text-sm shrink-0">Verification token</label>
          <input
            name="value"
            defaultValue={googleVerification}
            placeholder="google-site-verification token only"
            className="flex-1 border border-line px-3 py-2 text-sm"
          />
          <button className="border border-line px-3 py-2 text-xs uppercase tracking-wider">
            Save
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Autopost / ads / AI</h2>
        {freshSettings
          .filter((s) => s.key !== "seo.googleSiteVerification")
          .map((s) => (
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
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Job timing</h2>
        <p className="text-xs text-muted mb-4">
          Cron expressions control how often ingest, autopublish, social, and newsletter draft jobs
          should run (platform cron must call the matching API routes).
        </p>
        <div className="space-y-4">
          {jobs.map((j) => (
            <form
              key={j.id}
              action={updateJobSchedule.bind(null, j.name)}
              className="border border-line bg-paper p-4 grid gap-2 md:grid-cols-3 items-end"
            >
              <div>
                <div className="font-medium text-sm">{j.name}</div>
                <div className="text-xs text-muted mt-1">
                  Last: {j.lastRunAt ? j.lastRunAt.toISOString() : "never"} · {j.lastStatus || "—"}
                </div>
              </div>
              <label className="text-sm">
                Cron
                <input
                  name="cronExpr"
                  defaultValue={j.cronExpr || ""}
                  className="mt-1 w-full border border-line px-3 py-2"
                  placeholder="*/30 * * * *"
                />
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="isEnabled" defaultChecked={j.isEnabled} /> Enabled
                </label>
                <button className="border border-line px-3 py-2 text-xs">Save timing</button>
              </div>
            </form>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Categories</h2>
        <div className="border border-line bg-paper divide-y divide-line text-sm">
          {categories.map((c) => (
            <div key={c.id} className="p-3 flex flex-wrap justify-between gap-2">
              <span>{c.name}</span>
              <span className="text-xs text-muted">
                human approval {c.requireHumanApproval ? "yes" : "no"} · auto-publish{" "}
                {c.allowAutoPublish ? "yes" : "no"} · extra review {c.isHealthcare ? "yes" : "no"}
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
