import Link from "next/link";
import { ArticleCard } from "@/components/editorial/article-card";
import { AdSlot } from "@/components/ads/ad-slot";
import { NewsletterForm } from "@/components/marketing/newsletter-form";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { MedicalDisclaimer } from "@/components/editorial/trust";
import { LocationPicker } from "@/components/geo/location-picker";
import { ContinueReadingRail } from "@/components/engagement/continue-rail";
import { FictionSeriesCard } from "@/components/engagement/fiction-cards";
import { getReaderLocation } from "@/lib/geo/location";
import {
  findInternationalArticles,
  findLocalArticles,
  findPublishedArticles,
} from "@/lib/geo/query";
import { prisma } from "@/lib/db";

export default async function HomePage() {
  const loc = await getReaderLocation();
  const [latest, local, international, property, investment, blog, series] = await Promise.all([
    findPublishedArticles({ take: 8, preferLocal: true, location: loc }),
    findLocalArticles(4, loc),
    findInternationalArticles(6, loc),
    findPublishedArticles({
      take: 4,
      location: loc,
      where: { category: { slug: "property" }, isFiction: false },
    }),
    findPublishedArticles({
      take: 3,
      location: loc,
      where: { category: { slug: "investment" }, isFiction: false },
    }),
    findPublishedArticles({
      take: 3,
      preferLocal: true,
      location: loc,
      where: {
        isFiction: false,
        OR: [
          { category: { slug: "blog" } },
          { contentType: { in: ["EDUCATIONAL", "EXPLAINER"] } },
        ],
      },
    }),
    prisma.series.findMany({
      where: { isFiction: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
      include: {
        articles: {
          where: { editorialStatus: "PUBLISHED" },
          orderBy: { episodeNumber: "asc" },
          take: 1,
        },
        _count: { select: { articles: true } },
      },
    }),
  ]);

  const hero = latest[0];
  const rail = latest.slice(1, 5);
  const breaking = latest.slice(0, 3);

  return (
    <div>
      <AnalyticsBeacon path="/" />
      <div className="bg-ink text-paper">
        <div className="container-site py-2 text-xs flex gap-4 overflow-x-auto items-center">
          <span className="uppercase tracking-[0.16em] text-accent shrink-0">Breaking</span>
          {breaking.map((b) => (
            <Link key={b.id} href={`/article/${b.slug}`} className="hover:underline shrink-0">
              {b.title}
            </Link>
          ))}
        </div>
      </div>

      <div className="container-site py-8 space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-paper-deep/40 px-4 py-3">
          <div>
            <div className="text-[0.65rem] uppercase tracking-wider text-muted">Your edition</div>
            <p className="text-sm mt-1">
              {loc.country || loc.region ? (
                <>
                  Local desk for <strong>{loc.label}</strong> · mixed with international coverage
                </>
              ) : (
                <>Detecting your location to mix local and international news…</>
              )}
            </p>
          </div>
          <LocationPicker currentLabel={loc.label === "Detecting…" ? "Detecting…" : loc.label} />
        </div>

        <AdSlot placement="LEADERBOARD" />

        {hero ? (
          <ArticleCard article={hero} variant="hero" />
        ) : (
          <div className="py-16 text-center text-muted">
            No published stories yet. Seed the database or publish from the CMS.
          </div>
        )}

        <MedicalDisclaimer compact />
        <ContinueReadingRail />

        {series.length > 0 && (
          <section>
            <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
              <div>
                <div className="eyebrow">Stay up too late</div>
                <h2 className="font-[family-name:var(--font-display)] text-3xl">Fiction binge</h2>
              </div>
              <Link href="/blog?shelf=fiction" className="text-xs uppercase tracking-wider text-accent">
                All series
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {series.map((s) => {
                const first = s.articles[0];
                return (
                  <FictionSeriesCard
                    key={s.id}
                    title={s.title}
                    description={s.description}
                    coverImageUrl={s.coverImageUrl}
                    episodeCount={s._count.articles}
                    tagline={s.description?.split("—")[0]?.trim()}
                    href={first ? `/article/${first.slug}` : "/blog?shelf=fiction"}
                  />
                );
              })}
            </div>
          </section>
        )}

        {local.length > 0 && (
          <section>
            <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
              <h2 className="font-[family-name:var(--font-display)] text-3xl">
                Near you · {loc.label}
              </h2>
              <Link href="/news?scope=local" className="text-xs uppercase tracking-wider text-teal-deep">
                Local desk
              </Link>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              {local.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </section>
        )}

        <section className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8">
            <div className="flex items-end justify-between border-b border-line pb-2">
              <h2 className="font-[family-name:var(--font-display)] text-3xl">Latest</h2>
              <Link href="/news" className="text-xs uppercase tracking-wider text-teal-deep">
                View all
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-8">
              {rail.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </div>
          <aside className="space-y-6">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl border-b border-line pb-2">
                International
              </h2>
              {international.slice(0, 5).map((a) => (
                <ArticleCard key={a.id} article={a} variant="compact" />
              ))}
            </div>
            <AdSlot placement="SIDEBAR" />
            <div className="bg-ink text-paper p-5">
              <div className="eyebrow text-paper/60">Newsletter</div>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                Daily markets briefing
              </h3>
              <p className="mt-2 text-sm text-paper/70 mb-4">
                Property, investment, and business stories — concise and sourced.
              </p>
              <NewsletterForm topics={["property", "investment"]} />
            </div>
          </aside>
        </section>

        <Section title="Property" href="/category/property" articles={property} />
        <Section title="Investment" href="/category/investment" articles={investment} />
        <Section title="From the blog" href="/blog" articles={blog} />
      </div>
    </div>
  );
}

function Section({
  title,
  href,
  articles,
}: {
  title: string;
  href: string;
  articles: Awaited<ReturnType<typeof findPublishedArticles>>;
}) {
  if (!articles.length) return null;
  return (
    <section>
      <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">{title}</h2>
        <Link href={href} className="text-xs uppercase tracking-wider text-teal-deep">
          Section
        </Link>
      </div>
      <div className="grid md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </section>
  );
}
