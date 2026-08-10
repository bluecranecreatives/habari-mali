import Link from "next/link";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import { AdSlot } from "@/components/ads/ad-slot";
import { NewsletterForm } from "@/components/marketing/newsletter-form";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { MedicalDisclaimer } from "@/components/editorial/trust";

async function published(where: Record<string, unknown> = {}, take = 6) {
  return prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED", ...where },
    include: { author: true, category: true },
    orderBy: { publishedAt: "desc" },
    take,
  });
}

export default async function HomePage() {
  const [latest, healthcare, research, tech, wellness, business, opinion, blog] = await Promise.all([
    published({}, 8),
    published({ category: { slug: "healthcare" } }, 4),
    published({ category: { slug: "medical-research" } }, 3),
    published({ category: { slug: { in: ["health-technology", "ai-healthcare"] } } }, 3),
    published({ category: { slug: "wellness" } }, 3),
    published({ category: { slug: "business" } }, 3),
    published({ category: { slug: "opinion" } }, 3),
    published(
      {
        OR: [
          { category: { slug: "blog" } },
          { contentType: { in: ["EDUCATIONAL", "EXPLAINER"] } },
        ],
      },
      3,
    ),
  ]);

  const hero = latest[0];
  const rail = latest.slice(1, 5);
  const breaking = latest.slice(0, 3);

  return (
    <div>
      <AnalyticsBeacon path="/" />
      <div className="bg-ink text-paper">
        <div className="container-site py-2 text-xs flex gap-4 overflow-x-auto">
          <span className="uppercase tracking-[0.16em] text-accent shrink-0">Breaking</span>
          {breaking.map((b) => (
            <Link key={b.id} href={`/article/${b.slug}`} className="hover:underline shrink-0">
              {b.title}
            </Link>
          ))}
        </div>
      </div>

      <div className="container-site py-8 space-y-12">
        <AdSlot placement="LEADERBOARD" />

        {hero ? <ArticleCard article={hero} variant="hero" /> : (
          <div className="py-16 text-center text-muted">
            No published stories yet. Seed the database or publish from the CMS.
          </div>
        )}

        <MedicalDisclaimer compact />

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
                Most read
              </h2>
              {latest.slice(0, 5).map((a) => (
                <ArticleCard key={a.id} article={a} variant="compact" />
              ))}
            </div>
            <AdSlot placement="SIDEBAR" />
            <div className="bg-ink text-paper p-5">
              <div className="eyebrow text-paper/60">Newsletter</div>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                Daily healthcare briefing
              </h3>
              <p className="mt-2 text-sm text-paper/70 mb-4">
                Concise stories, clear sourcing, no clickbait.
              </p>
              <NewsletterForm topics={["healthcare"]} />
            </div>
          </aside>
        </section>

        <Section title="Healthcare" href="/category/healthcare" articles={healthcare} />
        <Section title="Research" href="/category/medical-research" articles={research} />
        <Section title="Health technology & AI" href="/category/ai-healthcare" articles={tech} />
        <Section title="Wellness" href="/category/wellness" articles={wellness} />
        <Section title="Business" href="/category/business" articles={business} />
        <Section title="From the blog" href="/blog" articles={blog} />
        {opinion.length > 0 && (
          <Section title="Opinion" href="/category/opinion" articles={opinion} />
        )}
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
  articles: Awaited<ReturnType<typeof published>>;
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
