import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { getAdPerformanceReport } from "@/lib/ads/performance";
import { formatUsd } from "@/lib/ads/earnings";
import { prisma } from "@/lib/db";

export default async function AdEarningsPage() {
  await requirePermission("ads.manage");
  const report = await getAdPerformanceReport(30);
  const liveAds = await prisma.advertisement.count({ where: { isActive: true } });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Ad earnings & monitoring</h1>
          <p className="text-sm text-muted mt-1">
            Impressions, clicks, CTR, CPM/CPC modeled revenue · last {report.days} days of event log
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link href="/admin/ads" className="border border-line bg-paper px-3 py-2">
            Manage ads
          </Link>
          <Link href="/admin/ads/partners" className="border border-line bg-paper px-3 py-2">
            Partners
          </Link>
          <Link href="/advertise" className="border border-line bg-paper px-3 py-2">
            Public opportunities
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ["Live ads", liveAds],
          ["Impressions (lifetime)", report.totals.impressions],
          ["Clicks (lifetime)", report.totals.clicks],
          ["CTR", `${report.totals.ctr}%`],
          ["Est. earnings", formatUsd(report.totals.revenue)],
        ].map(([label, value]) => (
          <div key={label as string} className="border border-line bg-paper p-4">
            <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
            <div className="text-2xl font-[family-name:var(--font-display)] mt-2">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">CPM-modeled revenue</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-2">
            {formatUsd(report.totals.cpmRevenue)}
          </div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">CPC-modeled revenue</div>
          <div className="text-3xl font-[family-name:var(--font-display)] mt-2">
            {formatUsd(report.totals.cpcRevenue)}
          </div>
        </div>
      </div>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Per-ad performance</h2>
        <div className="border border-line bg-paper overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted border-b border-line">
              <tr>
                <th className="text-left p-3">Ad</th>
                <th className="text-left p-3">Placement</th>
                <th className="text-right p-3">Impr.</th>
                <th className="text-right p-3">Clicks</th>
                <th className="text-right p-3">CTR</th>
                <th className="text-right p-3">Earnings</th>
                <th className="text-right p-3">Budget</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.rows.map((r) => (
                <tr key={r.id}>
                  <td className="p-3">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-muted">{r.isActive ? "active" : "off"}</div>
                  </td>
                  <td className="p-3 text-xs">{r.placement}</td>
                  <td className="p-3 text-right">{r.impressions}</td>
                  <td className="p-3 text-right">{r.clicks}</td>
                  <td className="p-3 text-right">{r.ctr}%</td>
                  <td className="p-3 text-right">
                    <div>{formatUsd(r.blendedRevenue)}</div>
                    <div className="text-[0.65rem] text-muted">
                      CPM {formatUsd(r.cpmRevenue)} · CPC {formatUsd(r.cpcRevenue)}
                    </div>
                  </td>
                  <td className="p-3 text-right text-xs">
                    {r.budgetCap != null ? (
                      <>
                        {r.budgetUsedPct}% of {formatUsd(r.budgetCap)}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
              {!report.rows.length && (
                <tr>
                  <td colSpan={7} className="p-6 text-muted">
                    No ads yet.{" "}
                    <Link href="/admin/ads" className="underline text-teal-deep">
                      Create an ad
                    </Link>{" "}
                    then visit the public site to generate impressions/clicks.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">
          Daily event log ({report.days}d)
        </h2>
        <p className="text-xs text-muted mb-3">
          Period events: {report.periodEvents.impressions} impressions · {report.periodEvents.clicks}{" "}
          clicks
        </p>
        <div className="border border-line bg-paper divide-y divide-line">
          {report.daily.map((d) => (
            <div key={d.date} className="p-3 text-sm flex justify-between gap-4">
              <span>{d.date}</span>
              <span className="text-muted">
                {d.impressions} impr · {d.clicks} clicks
              </span>
            </div>
          ))}
          {!report.daily.length && (
            <p className="p-4 text-sm text-muted">
              No ad events in this period yet. Open pages with live ads to start monitoring.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
