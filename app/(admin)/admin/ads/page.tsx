import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getAdProvider } from "@/lib/ads/provider";
import {
  createAdvertisement,
  deleteAdvertisement,
  toggleAdvertisement,
  updateAdvertisementSchedule,
} from "@/app/(admin)/admin/actions";
import { saveSetting } from "@/app/(admin)/admin/actions";

const PLACEMENTS = ["HEADER", "LEADERBOARD", "IN_ARTICLE", "SIDEBAR", "MOBILE", "NEWSLETTER"] as const;

function toLocalInput(d: Date | null | undefined) {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function AdminAdsPage() {
  await requirePermission("ads.manage");
  const ads = await prisma.advertisement.findMany({
    include: { campaign: true },
    orderBy: { createdAt: "desc" },
  });
  const provider = getAdProvider();
  const adsEnabled =
    (await prisma.setting.findUnique({ where: { key: "ads.enabled" } }))?.value ?? "true";

  const now = new Date();

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Advertising</h1>
        <p className="text-sm text-muted mt-1">
          Control placements, flight dates (start/end), and on/off. Direct-sold creatives override
          AdSense placeholders when active and in-window.
        </p>
      </div>

      <section className="border border-line bg-paper p-5 space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Global ad switch</h2>
        <p className="text-xs text-muted">
          AdSense client: {provider.isEnabled() ? "configured" : "not configured (direct ads still work)"}
        </p>
        <form action={saveSetting.bind(null, "ads.enabled")} className="flex flex-wrap gap-2 items-center">
          <select name="value" defaultValue={adsEnabled} className="border border-line px-3 py-2 text-sm">
            <option value="true">Ads enabled sitewide</option>
            <option value="false">Ads disabled sitewide</option>
          </select>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">Save</button>
        </form>
      </section>

      <form action={createAdvertisement} className="border border-line bg-paper p-5 grid gap-3 md:grid-cols-2">
        <h2 className="md:col-span-2 font-[family-name:var(--font-display)] text-2xl">Create ad</h2>
        <input name="name" required placeholder="Campaign / creative name" className="border border-line px-3 py-2" />
        <select name="placement" className="border border-line px-3 py-2" defaultValue="LEADERBOARD">
          {PLACEMENTS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input name="imageUrl" placeholder="Image URL" className="border border-line px-3 py-2" />
        <input name="targetUrl" placeholder="Click URL" className="border border-line px-3 py-2" />
        <label className="text-sm">
          Start
          <input type="datetime-local" name="startAt" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          End
          <input type="datetime-local" name="endAt" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <textarea
          name="htmlSnippet"
          rows={3}
          placeholder="Optional HTML snippet (trusted admin only)"
          className="md:col-span-2 border border-line px-3 py-2 font-mono text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked /> Active now
        </label>
        <button className="justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
          Create advertisement
        </button>
      </form>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">Inventory & timing</h2>
        <div className="space-y-4">
          {ads.map((ad) => {
            const inWindow =
              (!ad.startAt || ad.startAt <= now) && (!ad.endAt || ad.endAt >= now);
            const live = ad.isActive && inWindow;
            return (
              <div key={ad.id} className="border border-line bg-paper p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="font-medium">{ad.name}</div>
                    <div className="text-xs text-muted mt-1">
                      {ad.placement} · {live ? "LIVE" : ad.isActive ? "scheduled/expired" : "off"}
                      {ad.campaign ? ` · ${ad.campaign.name}` : ""}
                    </div>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <form action={toggleAdvertisement.bind(null, ad.id, !ad.isActive)}>
                      <button className="border border-line px-2 py-1">
                        {ad.isActive ? "Turn off" : "Turn on"}
                      </button>
                    </form>
                    <form action={deleteAdvertisement.bind(null, ad.id)}>
                      <button className="border border-line px-2 py-1 text-danger">Delete</button>
                    </form>
                  </div>
                </div>
                <form
                  action={updateAdvertisementSchedule.bind(null, ad.id)}
                  className="grid gap-2 md:grid-cols-2 text-sm"
                >
                  <input name="name" defaultValue={ad.name} className="border border-line px-3 py-2" />
                  <input
                    name="targetUrl"
                    defaultValue={ad.targetUrl || ""}
                    placeholder="Click URL"
                    className="border border-line px-3 py-2"
                  />
                  <input
                    name="imageUrl"
                    defaultValue={ad.imageUrl || ""}
                    placeholder="Image URL"
                    className="border border-line px-3 py-2 md:col-span-2"
                  />
                  <label>
                    Start
                    <input
                      type="datetime-local"
                      name="startAt"
                      defaultValue={toLocalInput(ad.startAt)}
                      className="mt-1 w-full border border-line px-3 py-2"
                    />
                  </label>
                  <label>
                    End
                    <input
                      type="datetime-local"
                      name="endAt"
                      defaultValue={toLocalInput(ad.endAt)}
                      className="mt-1 w-full border border-line px-3 py-2"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="isActive" defaultChecked={ad.isActive} /> Active
                  </label>
                  <button className="justify-self-start border border-line px-3 py-2 text-xs uppercase tracking-wider">
                    Update schedule
                  </button>
                </form>
              </div>
            );
          })}
          {!ads.length && (
            <p className="text-sm text-muted border border-line bg-paper p-4">
              No ads yet. Create one above to control a placement and flight window.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
