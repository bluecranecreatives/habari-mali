import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";

export const metadata = { title: "Latest news" };

export default async function NewsPage() {
  const articles = await prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED" },
    include: { author: true, category: true },
    orderBy: { publishedAt: "desc" },
    take: 40,
  });

  return (
    <div className="container-site py-10">
      <AnalyticsBeacon path="/news" />
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Latest news</h1>
      <p className="mt-3 text-muted max-w-2xl">
        Healthcare-first coverage with room for related world affairs.
      </p>
      <div className="mt-10 grid md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </div>
  );
}
