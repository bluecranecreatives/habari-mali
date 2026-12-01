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

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Explainers &amp; analysis",
  description: "Explainers and analysis from Habari Mali.",
};

type Props = { searchParams: Promise<{ shelf?: string }> };

export default async function BlogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const fiction = sp.shelf === "fiction";
  const loc = await getReaderLocation();

  const explainers = await findPublishedArticles({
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
  });

  if (!explainers.length && !fiction) notFound();

  return (
    <div>
      <AnalyticsBeacon path="/blog" />
      <header className="border-b border-line bg-paper-deep">
        <div className="container-site py-9 md:py-11">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="eyebrow text-teal-deep">Blog · Habari Mali</div>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl md:text-5xl tracking-tight">
                Explainers &amp; analysis
              </h1>
              <p className="mt-3 text-muted leading-relaxed text-base md:text-lg max-w-2xl">
                Clear, sourced explainers from Habari Mali — context behind property, markets, and business across Africa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <nav className="flex items-center gap-5 text-sm">
                <Link
                  href="/blog"
                  className={
                    !fiction
                      ? "text-ink font-medium border-b-2 border-teal pb-0.5"
                      : "text-muted hover:text-ink border-b-2 border-transparent pb-0.5"
                  }
                >
                  Explainers
                </Link>
                <Link
                  href="/blog?shelf=fiction"
                  className={
                    fiction
                      ? "text-ink font-medium border-b-2 border-teal pb-0.5"
                      : "text-muted hover:text-ink border-b-2 border-transparent pb-0.5"
                  }
                >
                  Serial fiction
                </Link>
              </nav>
              <div className="border border-line bg-paper">
                <LocationPicker currentLabel={loc.label} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container-site py-10 space-y-10">
        <ContinueReadingRail />
        <AdSlot placement="LEADERBOARD" />

        {fiction ? (
          <FictionShelf variant="full" />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <section className="lg:col-span-8">
              {explainers[0] ? (
                <ArticleCard article={explainers[0]} variant="hero" />
              ) : (
                <p className="text-sm text-muted">Publish Blog / Explainer pieces from the CMS.</p>
              )}
              {explainers.length > 1 && (
                <div className="mt-10">
                  <div className="flex items-end justify-between border-b border-line pb-2 mb-1">
                    <h2 className="font-[family-name:var(--font-display)] text-2xl">
                      More explainers
                    </h2>
                  </div>
                  {explainers.slice(1).map((a) => (
                    <ArticleCard key={a.id} article={a} variant="compact" />
                  ))}
                </div>
              )}
            </section>
            <aside className="lg:col-span-4 lg:border-l lg:border-line lg:pl-8 space-y-8">
              <div>
                <div className="eyebrow text-teal-deep">Newsletter</div>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                  Markets &amp; money, explained
                </h2>
                <p className="mt-2 text-sm text-muted mb-4">Free newsletter anytime. Or go Plus for fewer ads.</p>
                <NewsletterForm topics={["markets", "business"]} />
                <Link
                  href="/plus"
                  className="inline-block mt-4 text-xs uppercase tracking-wider text-teal-deep underline"
                >
                  Habari Mali Plus · $4.99/mo
                </Link>
              </div>
              <AdSlot placement="SIDEBAR" />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
