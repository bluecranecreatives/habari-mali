import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArticleCard } from "@/components/editorial/article-card";
import { FictionShelf } from "@/components/engagement/fiction-shelf";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { AdSlot } from "@/components/ads/ad-slot";
import { NewsletterForm } from "@/components/marketing/newsletter-form";
import { LocationPicker } from "@/components/geo/location-picker";
import { ContinueReadingRail } from "@/components/engagement/continue-rail";
import { getReaderLocation } from "@/lib/geo/location";
import { findPublishedArticles } from "@/lib/geo/query";

export const metadata: Metadata = {
  title: "Blog",
  description: "Explainers and analysis from Habari Mali.",
};
export const revalidate = 60;

type Props = { searchParams: Promise<{ shelf?: string }> };

export default async function BlogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const fiction = sp.shelf === "fiction";
  const loc = await getReaderLocation();

  const [explainers] = await Promise.all([
    findPublishedArticles({
      take: 12,
      preferLocal: true,
      location: loc,
      where: {
        isFiction: false,
        OR: [
          { category: { slug: { in: ["blog", "explainers"] } } },
          { contentType: { in: ["EDUCATIONAL", "EXPLAINER"] } },
        ],
      },
    }),
  ]);

  if (!explainers.length && !fiction) notFound();

  return (
    <div>
      <AnalyticsBeacon path="/blog" />
      <div className="border-b border-line bg-ink text-paper overflow-hidden relative">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_80%_20%,#0f6b6d,transparent_45%),radial-gradient(circle_at_10%_80%,#b85c38,transparent_40%)]" />
        <div className="container-site py-12 md:py-16 relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="eyebrow text-paper/55">Blog</div>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-5xl md:text-6xl tracking-tight">
                Explainers &amp; Analysis
              </h1>
              <p className="mt-4 text-paper/75 leading-relaxed text-lg">
                Clear, sourced explainers from Habari Mali — context behind property, markets, and business.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-xs uppercase tracking-wider">
                <Link
                  href="/blog"
                  className={`px-3 py-1.5 border ${!fiction ? "border-accent bg-accent/20 text-paper" : "border-paper/25 text-paper/80"}`}
                >
                  Explainers
                </Link>
                <Link
                  href="/blog?shelf=fiction"
                  className={`px-3 py-1.5 border ${fiction ? "border-accent bg-accent/20 text-paper" : "border-paper/25 text-paper/80"}`}
                >
                  Serial fiction
                </Link>
              </div>
            </div>
            <div className="bg-paper text-ink">
              <LocationPicker currentLabel={loc.label} />
            </div>
          </div>
        </div>
      </div>

      <div className="container-site py-10 space-y-14">
        <ContinueReadingRail />
        <AdSlot placement="LEADERBOARD" />

        {fiction ? (
          <FictionShelf variant="full" />
        ) : (
        <section className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
              <h2 className="font-[family-name:var(--font-display)] text-3xl">Explainers &amp; analysis</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-8">
              {explainers.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
              {!explainers.length && (
                <p className="text-sm text-muted">Publish Blog / Explainer pieces from the CMS.</p>
              )}
            </div>
          </div>
          <aside className="space-y-6">
            <AdSlot placement="SIDEBAR" />
            <div className="bg-ink text-paper p-5">
              <div className="eyebrow text-paper/60">Newsletter</div>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                Newsletter
              </h3>
              <p className="mt-2 text-sm text-paper/70 mb-4">
                Markets, property, and new fiction episodes.
              </p>
              <NewsletterForm topics={["blog", "property"]} />
              <Link
                href="/plus"
                className="inline-block mt-4 text-xs uppercase tracking-wider text-accent underline"
              >
                Habari Mali Plus · $4.99/mo
              </Link>
            </div>
          </aside>
        </section>
        )}
      </div>
    </div>
  );
}
