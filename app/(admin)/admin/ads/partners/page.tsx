import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";
import { getAdPerformanceReport } from "@/lib/ads/performance";
import { formatUsd } from "@/lib/ads/earnings";

type Partner = {
  name: string;
  tier: "1 — Best fit now" | "2 — Apply when traffic grows" | "3 — Secondary / niche";
  fit: string;
  trafficHint: string;
  payout: string;
  applyUrl: string;
  wireIn: string;
  caution?: string;
};

const PARTNERS: Partner[] = [
  {
    name: "Direct sponsorships (Habari Mali)",
    tier: "1 — Best fit now",
    fit: "Highest CPM for healthcare audiences — hospitals, insurers, healthtech, compliant pharma brand.",
    trafficHint: "Works at any size; sell packages on /advertise",
    payout: "Negotiated (often highest)",
    applyUrl: "/advertise",
    wireIn: "Admin → Ads: create creatives + Ad opportunities. Track in Ad earnings.",
  },
  {
    name: "Google AdSense",
    tier: "1 — Best fit now",
    fit: "Remnant fill when no direct ad is live. Global demand, easy start.",
    trafficHint: "No hard minimum; approval required",
    payout: "Lower–mid CPM (fills empty slots)",
    applyUrl: "https://www.google.com/adsense/start/",
    wireIn: "Admin → Ads → Google AdSense: paste ca-pub-… and slot IDs (already built).",
    caution: "Medical content policies apply — avoid unsafe health claims in pages/ads.",
  },
  {
    name: "Google Ad Manager",
    tier: "2 — Apply when traffic grows",
    fit: "Mix direct campaigns + AdSense/open auction. Needed for serious yield ops.",
    trafficHint: "Usually when you have steady traffic + direct deals",
    payout: "Depends on demand partners",
    applyUrl: "https://admanager.google.com/",
    wireIn: "Later: add Ad Manager GPT tags behind AdProvider (same slots).",
  },
  {
    name: "Mediavine",
    tier: "2 — Apply when traffic grows",
    fit: "Premium publisher network; strong RPM for content sites.",
    trafficHint: "Often ~50k+ sessions/month (confirm current reqs)",
    payout: "High RPM when accepted",
    applyUrl: "https://www.mediavine.com/",
    wireIn: "Replace remnant AdSense script with Mediavine after approval; keep direct-sold first.",
  },
  {
    name: "Raptive (ex-AdThrive)",
    tier: "2 — Apply when traffic grows",
    fit: "Premium network competing with Mediavine for mid/large publishers.",
    trafficHint: "Traffic thresholds apply (check current)",
    payout: "High RPM when accepted",
    applyUrl: "https://raptive.com/",
    wireIn: "Same pattern as Mediavine — network script as remnant filler.",
  },
  {
    name: "Freestar",
    tier: "2 — Apply when traffic grows",
    fit: "Header bidding / yield management for growing publishers.",
    trafficHint: "Mid-size+ sites preferred",
    payout: "Competitive programmatic",
    applyUrl: "https://freestar.com/",
    wireIn: "Integrate via AdProvider after contract; keep UX density low.",
  },
  {
    name: "Amazon Associates",
    tier: "3 — Secondary / niche",
    fit: "Affiliate on tools/books/devices — supplemental, not primary display.",
    trafficHint: "Any size",
    payout: "Commission-based",
    applyUrl: "https://affiliate-program.amazon.com/",
    wireIn: "Track as affiliate_click events; label clearly; avoid health claims.",
    caution: "Strict disclosure required. Risky for treatment/supplement claims.",
  },
  {
    name: "EthicalAds / Carbon-style",
    tier: "3 — Secondary / niche",
    fit: "Cleaner niche ads; lower volume, better brand safety.",
    trafficHint: "Developer/niche audiences",
    payout: "Modest",
    applyUrl: "https://www.ethicalads.io/",
    wireIn: "Optional secondary provider in AdSlot when no direct/AdSense unit.",
  },
];

export default async function AdPartnersPage() {
  await requirePermission("ads.manage");
  const adsense = await getAdSenseConfig();
  const report = await getAdPerformanceReport(30);

  const checklist = [
    {
      done: true,
      label: "Direct ad CMS + earnings tracking",
      href: "/admin/ads",
    },
    {
      done: true,
      label: "Public /advertise opportunities",
      href: "/advertise",
    },
    {
      done: adsense.enabled,
      label: "AdSense publisher ID configured",
      href: "/admin/ads",
    },
    {
      done: Object.values(adsense.slots).some(Boolean),
      label: "At least one AdSense slot ID set",
      href: "/admin/ads",
    },
    {
      done: report.totals.impressions > 0,
      label: "First live impressions recorded",
      href: "/admin/ads/earnings",
    },
    {
      done: report.totals.clicks > 0,
      label: "First ad clicks recorded",
      href: "/admin/ads/earnings",
    },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Ad partners</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Top-paying partners for a healthcare news platform — prioritized by brand safety and
            realistic Habari Mali fit. Direct + AdSense first; premium networks when traffic qualifies.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link href="/admin/ads" className="border border-line bg-paper px-3 py-2">
            Ads inventory
          </Link>
          <Link href="/admin/ads/earnings" className="border border-line bg-paper px-3 py-2">
            Earnings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Est. earnings</div>
          <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
            {formatUsd(report.totals.revenue)}
          </div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Impressions / clicks</div>
          <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
            {report.totals.impressions} / {report.totals.clicks}
          </div>
        </div>
        <div className="border border-line bg-paper p-4">
          <div className="text-xs uppercase tracking-wider text-muted">AdSense</div>
          <div className="text-2xl font-[family-name:var(--font-display)] mt-1">
            {adsense.enabled ? "Ready" : "Not set"}
          </div>
        </div>
      </div>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Setup checklist</h2>
        <ul className="border border-line bg-paper divide-y divide-line">
          {checklist.map((item) => (
            <li key={item.label} className="p-3 text-sm flex flex-wrap justify-between gap-2">
              <span>
                <span className={item.done ? "text-teal-deep" : "text-muted"}>
                  {item.done ? "✓" : "○"}
                </span>{" "}
                {item.label}
              </span>
              <Link href={item.href} className="text-xs underline text-teal-deep">
                Open
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Partner directory</h2>
        {PARTNERS.map((p) => (
          <article key={p.name} className="border border-line bg-paper p-5">
            <div className="eyebrow">{p.tier}</div>
            <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">{p.name}</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">{p.fit}</p>
            <dl className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Traffic</dt>
                <dd>{p.trafficHint}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Payout profile</dt>
                <dd>{p.payout}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-muted">How to wire on Habari Mali</dt>
                <dd className="mt-1">{p.wireIn}</dd>
              </div>
            </dl>
            {p.caution && (
              <p className="mt-3 text-xs text-accent border border-line p-2">{p.caution}</p>
            )}
            <div className="mt-4">
              <a
                href={p.applyUrl}
                className="text-xs uppercase tracking-wider text-teal-deep underline"
                {...(p.applyUrl.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {p.applyUrl.startsWith("http") ? "Apply / learn more" : "Open on site"}
              </a>
            </div>
          </article>
        ))}
      </section>

      <section className="border border-line bg-ink text-paper p-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Recommended sequence</h2>
        <ol className="mt-3 list-decimal pl-5 space-y-2 text-sm text-paper/85">
          <li>Sell direct packages (homepage, in-article, newsletter) via /advertise</li>
          <li>Approve AdSense → paste client + slot IDs in Admin → Ads</li>
          <li>Monitor CTR/earnings in Ad earnings for 2–4 weeks</li>
          <li>Apply to Mediavine/Raptive once traffic qualifies</li>
          <li>Graduate remnant + direct to Google Ad Manager</li>
        </ol>
      </section>
    </div>
  );
}
