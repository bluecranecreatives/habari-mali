import { requirePermission } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/analytics";

export default async function AdminAnalyticsPage() {
  await requirePermission("analytics.read");
  const summary = await getAnalyticsSummary(30);

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Analytics</h1>
      <p className="text-sm text-muted mb-8">First-party events (last 30 days). Optional GA4 via env.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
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
    </div>
  );
}
