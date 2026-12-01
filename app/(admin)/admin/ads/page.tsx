import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getAdProvider } from "@/lib/ads/provider";
import { estimatedEarnings, formatUsd } from "@/lib/ads/earnings";
import {
  createAdvertisement,
  deleteAdvertisement,
  deleteAdOpportunity,
  saveAdOpportunity,
  saveAdSenseConfig,
  saveSetting,
  toggleAdvertisement,
  updateAdvertisement,
} from "@/app/(admin)/admin/actions";
import { SubmitButton } from "@/components/admin/submit-button";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";

const PLACEMENTS = ["HEADER", "LEADERBOARD", "IN_ARTICLE", "SIDEBAR", "MOBILE", "NEWSLETTER"] as const;

function toLocalInput(d: Date | null | undefined) {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminAdsPage({ searchParams }: Props) {
  await requirePermission("ads.manage");
  const sp = await searchParams;
  const ads = await prisma.advertisement.findMany({
    include: { campaign: true },
    orderBy: { createdAt: "desc" },
  });
  let opportunities = await prisma.adOpportunity.findMany({ orderBy: { sortOrder: "asc" } });
  if (!opportunities.length) {
    await seedDefaultOpportunities();
    opportunities = await prisma.adOpportunity.findMany({ orderBy: { sortOrder: "asc" } });
  }

  const provider = getAdProvider();
  const adsense = await getAdSenseConfig();
  const adsEnabled =
    (await prisma.setting.findUnique({ where: { key: "ads.enabled" } }))?.value ?? "true";
  const now = new Date();

  const totals = ads.reduce(
    (acc, ad) => {
      const e = estimatedEarnings({
        impressions: ad.impressions,
        clicks: ad.clicks,
        cpmRate: ad.cpmRate,
        cpcRate: ad.cpcRate,
      });
      acc.impressions += ad.impressions;
      acc.clicks += ad.clicks;
      acc.revenue += e.blendedRevenue;
      return acc;
    },
    { impressions: 0, clicks: 0, revenue: 0 },
  );

  const flash =
    sp.created === "1"
      ? "Ad created."
      : sp.updated === "1"
        ? "Ad updated."
        : sp.deleted === "1"
          ? "Ad deleted."
          : sp.toggled === "1"
            ? "Ad status updated."
            : sp.opportunity
              ? "Ad opportunity saved."
              : sp.adsense === "1"
                ? "AdSense settings saved."
                : null;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Advertising</h1>
        <p className="text-sm text-muted mt-1">
          Create, edit, delete creatives · track impressions/clicks · estimate earnings · manage
          public ad opportunities.{" "}
          <Link href="/admin/ads/earnings" className="underline text-teal-deep">
            Open earnings monitor
          </Link>
          {" · "}
          <Link href="/admin/ads/partners" className="underline text-teal-deep">
            Ad partners guide
          </Link>
        </p>
      </div>

      {flash && (
        <div className="border border-teal bg-paper p-4 text-sm font-medium">{flash}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Impressions</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-1">
            {totals.impressions.toLocaleString()}
          </div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Clicks</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-1">
            {totals.clicks.toLocaleString()}
          </div>
          <div className="text-xs text-muted mt-1">
            CTR{" "}
            {totals.impressions
              ? ((totals.clicks / totals.impressions) * 100).toFixed(2)
              : "0.00"}
            %
          </div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Est. earnings</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-1">
            {formatUsd(totals.revenue)}
          </div>
          <div className="text-xs text-muted mt-1">CPM + CPC modeled from rate cards</div>
        </div>
      </div>

      <section className="border border-line bg-paper p-5 space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Global ad switch</h2>
        <p className="text-xs text-muted">
          AdSense: {provider.isEnabled() || adsense.enabled ? "configured" : "not configured"} ·
          direct-sold ads still track earnings below
        </p>
        <form action={saveSetting.bind(null, "ads.enabled")} className="flex flex-wrap gap-2 items-center">
          <select name="value" defaultValue={adsEnabled} className="border border-line px-3 py-2 text-sm">
            <option value="true">Ads enabled sitewide</option>
            <option value="false">Ads disabled sitewide</option>
          </select>
          <SubmitButton pendingLabel="Saving…" className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Save
          </SubmitButton>
        </form>
      </section>

      <form action={saveAdSenseConfig} className="border border-line bg-paper p-5 grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Google AdSense</h2>
          <p className="text-xs text-muted mt-1">
            Paste your publisher ID and ad unit slot IDs from AdSense. Direct-sold creatives still
            win when live; AdSense fills empty slots.
          </p>
        </div>
        <label className="md:col-span-2 text-sm">
          Publisher client ID (ca-pub-…)
          <input
            name="clientId"
            defaultValue={adsense.clientId}
            placeholder="ca-pub-xxxxxxxxxxxxxxxx"
            className="mt-1 w-full border border-line px-3 py-2 font-mono text-sm"
          />
        </label>
        {(["HEADER", "LEADERBOARD", "IN_ARTICLE", "SIDEBAR", "MOBILE"] as const).map((p) => (
          <label key={p} className="text-sm">
            {p} slot ID
            <input
              name={`slot_${p}`}
              defaultValue={adsense.slots[p] || ""}
              placeholder="1234567890"
              className="mt-1 w-full border border-line px-3 py-2 font-mono text-sm"
            />
          </label>
        ))}
        <SubmitButton
          pendingLabel="Saving…"
          className="md:col-span-2 justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider"
        >
          Save AdSense wiring
        </SubmitButton>
      </form>

      <form action={createAdvertisement} className="border border-line bg-paper p-5 grid gap-3 md:grid-cols-2">
        <h2 className="md:col-span-2 font-[family-name:var(--font-display)] text-2xl">Create ad</h2>
        <input name="name" required placeholder="Creative name" className="border border-line px-3 py-2" />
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
          CPM rate (USD)
          <input type="number" step="0.01" name="cpmRate" defaultValue={5} className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          CPC rate (USD)
          <input type="number" step="0.01" name="cpcRate" defaultValue={0.4} className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          Budget cap (USD, optional)
          <input type="number" step="0.01" name="budgetCap" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          Start
          <input type="datetime-local" name="startAt" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <label className="text-sm">
          End
          <input type="datetime-local" name="endAt" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <textarea name="htmlSnippet" rows={2} placeholder="Optional HTML" className="md:col-span-2 border border-line px-3 py-2 font-mono text-sm" />
        <input name="notes" placeholder="Internal notes" className="md:col-span-2 border border-line px-3 py-2" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked /> Active now
        </label>
        <SubmitButton pendingLabel="Creating…" className="justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
          Create advertisement
        </SubmitButton>
      </form>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">Inventory · edit / delete · progress</h2>
        <div className="space-y-4">
          {ads.map((ad) => {
            const inWindow =
              (!ad.startAt || ad.startAt <= now) && (!ad.endAt || ad.endAt >= now);
            const live = ad.isActive && inWindow;
            const earn = estimatedEarnings({
              impressions: ad.impressions,
              clicks: ad.clicks,
              cpmRate: ad.cpmRate,
              cpcRate: ad.cpcRate,
            });
            const budgetUsed =
              ad.budgetCap && ad.budgetCap > 0
                ? Math.min(100, Math.round((earn.blendedRevenue / ad.budgetCap) * 100))
                : null;

            return (
              <div key={ad.id} className="border border-line bg-paper p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{ad.name}</div>
                    <div className="text-xs text-muted mt-1">
                      {ad.placement} · {live ? "LIVE" : ad.isActive ? "scheduled/expired" : "off"}
                    </div>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <form action={toggleAdvertisement.bind(null, ad.id, !ad.isActive)}>
                      <SubmitButton pendingLabel="…" className="border border-line px-2 py-1">
                        {ad.isActive ? "Turn off" : "Turn on"}
                      </SubmitButton>
                    </form>
                    <form action={deleteAdvertisement.bind(null, ad.id)}>
                      <SubmitButton pendingLabel="…" className="border border-line px-2 py-1 text-danger">
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm border border-line p-3 bg-paper-deep/40">
                  <div>
                    <div className="text-xs text-muted uppercase tracking-wider">Impressions</div>
                    <div className="font-[family-name:var(--font-display)] text-xl">{ad.impressions}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted uppercase tracking-wider">Clicks</div>
                    <div className="font-[family-name:var(--font-display)] text-xl">{ad.clicks}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted uppercase tracking-wider">CTR</div>
                    <div className="font-[family-name:var(--font-display)] text-xl">{earn.ctr}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted uppercase tracking-wider">Est. earnings</div>
                    <div className="font-[family-name:var(--font-display)] text-xl">{formatUsd(earn.blendedRevenue)}</div>
                    <div className="text-[0.65rem] text-muted">
                      CPM {formatUsd(earn.cpmRevenue)} · CPC {formatUsd(earn.cpcRevenue)}
                    </div>
                  </div>
                </div>

                {budgetUsed !== null && (
                  <div>
                    <div className="flex justify-between text-xs text-muted mb-1">
                      <span>Budget progress</span>
                      <span>
                        {formatUsd(earn.blendedRevenue)} / {formatUsd(ad.budgetCap || 0)} ({budgetUsed}%)
                      </span>
                    </div>
                    <div className="h-2 bg-paper-deep border border-line">
                      <div className="h-full bg-teal" style={{ width: `${budgetUsed}%` }} />
                    </div>
                  </div>
                )}

                <form action={updateAdvertisement.bind(null, ad.id)} className="grid gap-2 md:grid-cols-2 text-sm">
                  <input name="name" defaultValue={ad.name} className="border border-line px-3 py-2" />
                  <select name="placement" defaultValue={ad.placement} className="border border-line px-3 py-2">
                    {PLACEMENTS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <input name="targetUrl" defaultValue={ad.targetUrl || ""} placeholder="Click URL" className="border border-line px-3 py-2" />
                  <input name="imageUrl" defaultValue={ad.imageUrl || ""} placeholder="Image URL" className="border border-line px-3 py-2" />
                  <label>
                    CPM
                    <input type="number" step="0.01" name="cpmRate" defaultValue={ad.cpmRate} className="mt-1 w-full border border-line px-3 py-2" />
                  </label>
                  <label>
                    CPC
                    <input type="number" step="0.01" name="cpcRate" defaultValue={ad.cpcRate} className="mt-1 w-full border border-line px-3 py-2" />
                  </label>
                  <label>
                    Budget cap
                    <input type="number" step="0.01" name="budgetCap" defaultValue={ad.budgetCap ?? ""} className="mt-1 w-full border border-line px-3 py-2" />
                  </label>
                  <label>
                    Start
                    <input type="datetime-local" name="startAt" defaultValue={toLocalInput(ad.startAt)} className="mt-1 w-full border border-line px-3 py-2" />
                  </label>
                  <label>
                    End
                    <input type="datetime-local" name="endAt" defaultValue={toLocalInput(ad.endAt)} className="mt-1 w-full border border-line px-3 py-2" />
                  </label>
                  <textarea name="htmlSnippet" rows={2} defaultValue={ad.htmlSnippet || ""} placeholder="HTML" className="md:col-span-2 border border-line px-3 py-2 font-mono text-xs" />
                  <input name="notes" defaultValue={ad.notes || ""} placeholder="Notes" className="md:col-span-2 border border-line px-3 py-2" />
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="isActive" defaultChecked={ad.isActive} /> Active
                  </label>
                  <SubmitButton pendingLabel="Saving…" className="justify-self-start border border-line px-3 py-2 text-xs uppercase tracking-wider">
                    Save edits
                  </SubmitButton>
                </form>
              </div>
            );
          })}
          {!ads.length && (
            <p className="text-sm text-muted border border-line bg-paper p-4">
              No ads yet. Create one above — progress and earnings appear after impressions/clicks.
            </p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl">Ad opportunities</h2>
            <p className="text-sm text-muted">
              Packages shown on <Link href="/advertise" className="underline text-teal-deep">/advertise</Link> for sponsors.
            </p>
          </div>
        </div>

        <form action={saveAdOpportunity} className="border border-line bg-paper p-4 grid gap-3 md:grid-cols-2">
          <h3 className="md:col-span-2 font-medium">Add opportunity</h3>
          <input name="title" required placeholder="Title e.g. Homepage leaderboard" className="border border-line px-3 py-2" />
          <select name="placement" defaultValue="LEADERBOARD" className="border border-line px-3 py-2">
            {PLACEMENTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input name="cpmFrom" type="number" step="0.01" defaultValue={8} placeholder="CPM from" className="border border-line px-3 py-2" />
          <input name="cpcFrom" type="number" step="0.01" defaultValue={0.45} placeholder="CPC from" className="border border-line px-3 py-2" />
          <input name="monthlyFrom" type="number" step="1" placeholder="Monthly from (USD)" className="border border-line px-3 py-2" />
          <input name="sortOrder" type="number" defaultValue={0} className="border border-line px-3 py-2" />
          <textarea name="description" rows={2} placeholder="Description" className="md:col-span-2 border border-line px-3 py-2" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isAvailable" defaultChecked /> Available
          </label>
          <SubmitButton pendingLabel="Saving…" className="justify-self-start bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Publish opportunity
          </SubmitButton>
        </form>

        <div className="space-y-3">
          {opportunities.map((o) => (
            <div key={o.id} className="border border-line bg-paper p-4 flex flex-wrap justify-between gap-3 text-sm">
              <div>
                <div className="font-medium">{o.title}</div>
                <div className="text-xs text-muted mt-1">
                  {o.placement} · CPM from {formatUsd(o.cpmFrom)} · CPC from {formatUsd(o.cpcFrom)}
                  {o.monthlyFrom ? ` · monthly from ${formatUsd(o.monthlyFrom)}` : ""}
                  {" · "}
                  {o.isAvailable ? "available" : "sold out"}
                </div>
                {o.description && <p className="mt-2 text-muted">{o.description}</p>}
              </div>
              <form action={deleteAdOpportunity.bind(null, o.id)}>
                <SubmitButton pendingLabel="…" className="border border-line px-2 py-1 text-xs text-danger">
                  Delete
                </SubmitButton>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

async function seedDefaultOpportunities() {
  const defaults = [
    {
      title: "Homepage leaderboard",
      placement: "LEADERBOARD",
      description: "Premium above-the-fold placement on the Habari Mali homepage.",
      cpmFrom: 12,
      cpcFrom: 0.55,
      monthlyFrom: 2500,
      sortOrder: 1,
    },
    {
      title: "In-article property & markets",
      placement: "IN_ARTICLE",
      description: "Native in-article unit on property, investment, and business stories.",
      cpmFrom: 9,
      cpcFrom: 0.45,
      monthlyFrom: 1800,
      sortOrder: 2,
    },
    {
      title: "Newsletter sponsorship",
      placement: "NEWSLETTER",
      description: "Sponsored slot in the daily/weekly markets briefing.",
      cpmFrom: 15,
      cpcFrom: 0.7,
      monthlyFrom: 3200,
      sortOrder: 3,
    },
    {
      title: "Sidebar run-of-site",
      placement: "SIDEBAR",
      description: "Always-on sidebar across category and article pages.",
      cpmFrom: 6,
      cpcFrom: 0.35,
      monthlyFrom: 900,
      sortOrder: 4,
    },
  ];
  for (const d of defaults) {
    await prisma.adOpportunity.create({ data: d });
  }
}
