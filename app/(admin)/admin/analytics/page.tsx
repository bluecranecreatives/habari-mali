import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/analytics";
import { getAdPerformanceReport } from "@/lib/ads/performance";
import { formatUsd } from "@/lib/ads/earnings";

export default async function AdminAnalyticsPage() {
  await requirePermission("analytics.read");
  const summary = await getAnalyticsSummary(30);
  const ads = await getAdPerformanceReport(30);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Analytics</h1>
        <p className="text-sm text-muted">
          First-party traffic + ad monitoring (last 30 days). Optional GA4 via env.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ["Page views", summary.pageViews],
          ["Sessions", summary.uniqueSessions],
          ["Newsletter signups", summary.newsletterSignups],
          ["Affiliate clicks", summary.affiliateClicks],
        ].map(([label, value]) => (
          <div key={label as string} className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
            <div className="text-3xl font-[family-name:var(--font-display)] mt-2">{value as number}</div>
          </div>
        ))}
      </div>

      <section>
        <div className="flex items-end justify-between mb-4 gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Ad earnings & clicks</h2>
          <Link href="/admin/ads/earnings" className="text-xs uppercase tracking-wider text-teal-deep">
            Full monitoring
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Ad impressions</div>
            <div className="text-3xl font-[family-name:var(--font-display)] mt-2">
              {ads.totals.impressions}
            </div>
            <div className="text-xs text-muted mt-1">{ads.periodEvents.impressions} in 30d log</div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Ad clicks</div>
            <div className="text-3xl font-[family-name:var(--font-display)] mt-2">{ads.totals.clicks}</div>
            <div className="text-xs text-muted mt-1">{ads.periodEvents.clicks} in 30d log</div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">CTR</div>
            <div className="text-3xl font-[family-name:var(--font-display)] mt-2">{ads.totals.ctr}%</div>
          </div>
          <div className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Est. earnings</div>
            <div className="text-3xl font-[family-name:var(--font-display)] mt-2">
              {formatUsd(ads.totals.revenue)}
            </div>
            <div className="text-xs text-muted mt-1">
              CPM {formatUsd(ads.totals.cpmRevenue)} · CPC {formatUsd(ads.totals.cpcRevenue)}
            </div>
          </div>
        </div>

        <div className="border border-line bg-paper divide-y divide-line">
          {ads.rows.slice(0, 5).map((r) => (
            <div key={r.id} className="p-3 text-sm flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-xs text-muted">
                  {r.placement} · {r.impressions} impr · {r.clicks} clicks · CTR {r.ctr}%
                </div>
              </div>
              <div className="text-sm font-medium">{formatUsd(r.blendedRevenue)}</div>
            </div>
          ))}
          {!ads.rows.length && (
            <p className="p-4 text-sm text-muted">
              No ad performance yet.{" "}
              <Link href="/admin/ads" className="underline text-teal-deep">
                Create and activate an ad
              </Link>
              .
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Top paths</h2>
        <ul className="border border-line bg-paper divide-y divide-line">
          {summary.topPaths.map((p) => (
            <li key={p.path} className="p-3 text-sm flex justify-between">
              <span>{p.path}</span>
              <span className="text-muted">{p.count}</span>
            </li>
          ))}
          {!summary.topPaths.length && <li className="p-4 text-sm text-muted">No events yet.</li>}
        </ul>
      </section>
    </div>
  );
}
