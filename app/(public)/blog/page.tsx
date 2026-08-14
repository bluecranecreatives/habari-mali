import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { AdSlot } from "@/components/ads/ad-slot";
import { NewsletterForm } from "@/components/marketing/newsletter-form";
import { LocationPicker } from "@/components/geo/location-picker";
import { ContinueReadingRail } from "@/components/engagement/continue-rail";
import {
  FictionEpisodeCard,
  FictionSeriesCard,
} from "@/components/engagement/fiction-cards";
import { getReaderLocation } from "@/lib/geo/location";
import { findPublishedArticles } from "@/lib/geo/query";

export const metadata: Metadata = {
  title: "Blog & Fiction",
  description:
    "Habari Mali Blog — explainers, analysis, and bingeable fictional series. Fiction is clearly labeled and never investment advice.",
};

type Props = { searchParams: Promise<{ shelf?: string }> };

export default async function BlogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const shelf = sp.shelf || "all";
  const loc = await getReaderLocation();

  const [seriesList, fictionEps, explainers] = await Promise.all([
    prisma.series.findMany({
      where: { isFiction: true },
      orderBy: { sortOrder: "asc" },
      include: {
        articles: {
          where: { editorialStatus: "PUBLISHED" },
          orderBy: { episodeNumber: "asc" },
          take: 1,
        },
        _count: { select: { articles: true } },
      },
    }),
    prisma.article.findMany({
      where: { editorialStatus: "PUBLISHED", isFiction: true },
      include: {
        author: true,
        category: true,
        series: { include: { _count: { select: { articles: true } } } },
      },
      orderBy: [{ publishedAt: "desc" }],
      take: 12,
    }),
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

  return (
    <div>
      <AnalyticsBeacon path="/blog" />
      <div className="border-b border-line bg-ink text-paper overflow-hidden relative">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_80%_20%,#0f6b6d,transparent_45%),radial-gradient(circle_at_10%_80%,#b85c38,transparent_40%)]" />
        <div className="container-site py-12 md:py-16 relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="eyebrow text-paper/55">Newsroom · Stories · Series</div>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-5xl md:text-6xl tracking-tight">
                Blog &amp; Fiction
              </h1>
              <p className="mt-4 text-paper/75 leading-relaxed text-lg">
                Real explainers when you want clarity. Serialized fiction when you want to stay up
                too late. Every fictional piece is labeled — never confused with news or medical
                advice.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-xs uppercase tracking-wider">
                {[
                  { id: "all", label: "Everything", href: "/blog" },
                  { id: "fiction", label: "Fiction series", href: "/blog?shelf=fiction" },
                  { id: "explainers", label: "Explainers", href: "/blog?shelf=explainers" },
                ].map((t) => (
                  <Link
                    key={t.id}
                    href={t.href}
                    className={`px-3 py-1.5 border ${
                      shelf === t.id
                        ? "border-accent bg-accent/20 text-paper"
                        : "border-paper/25 text-paper/80"
                    }`}
                  >
                    {t.label}
                  </Link>
                ))}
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

        {(shelf === "all" || shelf === "fiction") && (
          <section>
            <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
              <div>
                <div className="eyebrow">Binge shelf</div>
                <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl">
                  Fiction series
                </h2>
              </div>
              <span className="text-xs text-muted uppercase tracking-wider">Clearly labeled fiction</span>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {seriesList.map((s) => {
                const first = s.articles[0];
                const tagline = s.description?.split("—")[0]?.trim();
                return (
                  <FictionSeriesCard
                    key={s.id}
                    title={s.title}
                    description={s.description}
                    coverImageUrl={s.coverImageUrl}
                    episodeCount={s._count.articles}
                    tagline={tagline}
                    href={first ? `/article/${first.slug}` : "/blog?shelf=fiction"}
                  />
                );
              })}
              {!seriesList.length && (
                <p className="text-sm text-muted md:col-span-3">
                  Fiction series seeding… run <code>npm run seed:fiction</code>.
                </p>
              )}
            </div>
          </section>
        )}

        {(shelf === "all" || shelf === "fiction") && fictionEps.length > 0 && (
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-3xl border-b border-line pb-2 mb-6">
              Latest episodes
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {fictionEps.map((a) => (
                <FictionEpisodeCard
                  key={a.id}
                  title={a.title}
                  subtitle={a.subtitle}
                  image={a.featuredImageUrl}
                  href={`/article/${a.slug}`}
                  episodeLabel={
                    a.series?.title
                      ? `Ep ${a.episodeNumber}/${a.series._count.articles} · ${a.series.title}`
                      : a.localeLabel || "Fiction"
                  }
                />
              ))}
            </div>
          </section>
        )}

        {(shelf === "all" || shelf === "explainers") && (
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
                <div className="eyebrow text-paper/60">Don&apos;t break the streak</div>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                  New episodes + briefings
                </h3>
                <p className="mt-2 text-sm text-paper/70 mb-4">
                  Free newsletter anytime. Or go Plus for early fiction &amp; fewer ads.
                </p>
                <NewsletterForm topics={["blog", "fiction", "property"]} />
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
