import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/ads/earnings";
import { LeadForm } from "@/components/marketing/lead-form";
import { PlacementMap } from "@/components/marketing/placement-map";

export const metadata = { title: "Advertise" };

export default async function AdvertisePage() {
  let opportunities = await prisma.adOpportunity.findMany({
    where: { isAvailable: true },
    orderBy: { sortOrder: "asc" },
  });

  if (!opportunities.length) {
    opportunities = [
      {
        id: "fallback-1",
        title: "Homepage leaderboard",
        placement: "LEADERBOARD",
        description: "Premium above-the-fold placement on the Habari Mali homepage.",
        cpmFrom: 12,
        cpcFrom: 0.55,
        monthlyFrom: 2500,
        isAvailable: true,
        sortOrder: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "fallback-2",
        title: "In-article property & markets",
        placement: "IN_ARTICLE",
        description: "Native in-article unit on property, investment, and business stories.",
        cpmFrom: 9,
        cpcFrom: 0.45,
        monthlyFrom: 1800,
        isAvailable: true,
        sortOrder: 2,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "fallback-3",
        title: "Newsletter sponsorship",
        placement: "NEWSLETTER",
        description: "Sponsored slot in markets briefings.",
        cpmFrom: 15,
        cpcFrom: 0.7,
        monthlyFrom: 3200,
        isAvailable: true,
        sortOrder: 3,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }

  return (
    <div className="container-site py-12 max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Advertise with Habari Mali</h1>
      <p className="mt-4 text-muted leading-relaxed">
        Reach readers focused on property, investment, business, and related markets. Direct
        placements are clearly labeled. Rate cards below are starting points — ask for a custom
        package.
      </p>
      <PlacementMap domain="habarimali.com" />

      <section className="mt-10 space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">Current opportunities</h2>
        {opportunities.map((o) => (
          <article key={o.id} className="border border-line p-5">
            <div className="eyebrow">{o.placement}</div>
            <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">{o.title}</h3>
            {o.description && <p className="mt-2 text-sm text-muted leading-relaxed">{o.description}</p>}
            <dl className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">CPM from</dt>
                <dd className="font-medium">{formatUsd(o.cpmFrom)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">CPC from</dt>
                <dd className="font-medium">{formatUsd(o.cpcFrom)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Monthly from</dt>
                <dd className="font-medium">{o.monthlyFrom ? formatUsd(o.monthlyFrom) : "Custom"}</dd>
              </div>
            </dl>
          </article>
        ))}
      </section>

      <section className="mt-10 border border-line bg-paper p-6">
        <LeadForm kind="ADVERTISE" />
      </section>

      <section className="mt-10 border border-line bg-ink text-paper p-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Prefer email?</h2>
        <p className="mt-2 text-sm text-paper/75">
          Email <a className="underline" href="mailto:habarimaliafrica@gmail.com">habarimaliafrica@gmail.com</a> with
          goals, markets, flight dates, and budget. Sponsored articles and category takeovers available on request.
        </p>
        <p className="mt-4 text-xs text-paper/55">
          See also <Link href="/editorial-policy" className="underline">Editorial Policy</Link> — commercial content is labeled.
        </p>
      </section>
    </div>
  );
}
