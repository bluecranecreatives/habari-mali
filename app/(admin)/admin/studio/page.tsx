import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { listAIProviderOptions } from "@/lib/ai";
import { getSocialConnectorStatus } from "@/lib/social/connectors";
import { generateStudioCampaign } from "@/app/(admin)/admin/actions";

export default async function AdminStudioPage() {
  await requirePermission(["social.manage", "ai.run"]);
  const [campaigns, aiOptions, social] = await Promise.all([
    prisma.socialCampaign.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    listAIProviderOptions(),
    getSocialConnectorStatus(),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Content Studio</h1>
        <p className="text-sm text-muted mt-2 max-w-2xl">
          Tell AI what to create. Review platform previews (Facebook, Instagram, X, LinkedIn,
          WhatsApp, Telegram), then approve and post in one click. For binge fiction episodes, use{" "}
          <Link href="/admin/fiction" className="text-teal-deep underline">
            AI Fiction Studio
          </Link>
          .
        </p>
        <p className="text-xs text-muted mt-2">
          Social connector: <strong>{social.provider}</strong>
          {social.configured ? " · live" : " · CMS-only until Ayrshare is configured"} · Manage AI
          under{" "}
          <Link href="/admin/integrations" className="text-teal-deep underline">
            Integrations
          </Link>
        </p>
      </div>

      <section className="border border-line bg-paper p-5 space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">New campaign</h2>
        <form action={generateStudioCampaign} className="space-y-4">
          <label className="block text-sm">
            Brief for AI — what should we create?
            <textarea
              name="brief"
              required
              rows={5}
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="Example: Announce our new weekly public-health briefing series for international readers. Tone: calm, credible. CTA: subscribe to newsletter."
            />
          </label>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm">
              AI provider
              <select name="aiSlug" className="mt-1 w-full border border-line px-3 py-2" defaultValue="auto">
                {aiOptions.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Image
              <select name="imageMode" className="mt-1 w-full border border-line px-3 py-2" defaultValue="opensource">
                <option value="opensource">Open source (Unsplash/Pexels → placeholder)</option>
                <option value="ai">AI generate (OpenAI DALL·E, else open source)</option>
                <option value="none">No image</option>
              </select>
            </label>
            <label className="text-sm">
              Link URL (optional)
              <input
                name="linkUrl"
                type="url"
                className="mt-1 w-full border border-line px-3 py-2"
                placeholder="https://medinsight.news/..."
              />
            </label>
          </div>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Generate for all platforms
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Recent campaigns</h2>
        <div className="border border-line bg-paper divide-y divide-line">
          {campaigns.map((c) => (
            <Link
              key={c.id}
              href={`/admin/studio/${c.id}`}
              className="block p-4 hover:bg-paper-deep/40"
            >
              <div className="text-xs uppercase tracking-wider text-muted">
                {c.status} · {c.aiProvider || "ai"} · {c.createdAt.toISOString().slice(0, 16)}
              </div>
              <div className="font-[family-name:var(--font-display)] text-xl mt-1">{c.title}</div>
              <p className="text-sm text-muted mt-1 line-clamp-2">{c.brief}</p>
            </Link>
          ))}
          {!campaigns.length && (
            <p className="p-6 text-sm text-muted">No campaigns yet — create one above.</p>
          )}
        </div>
      </section>
    </div>
  );
}
