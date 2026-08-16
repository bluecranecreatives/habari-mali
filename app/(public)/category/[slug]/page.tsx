import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { LocationPicker } from "@/components/geo/location-picker";
import { getReaderLocation } from "@/lib/geo/location";
import { findPublishedArticles } from "@/lib/geo/query";
import type { Metadata } from "next";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  return {
    title: category?.name || "Category",
    description: category?.description || undefined,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) notFound();
  const loc = await getReaderLocation();

  const articles = await findPublishedArticles({
    take: 30,
    preferLocal: true,
    location: loc,
    where: { categoryId: category.id },
  });

  return (
    <div className="container-site py-10">
      <AnalyticsBeacon path={`/category/${slug}`} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">Section</div>
          <h1 className="font-[family-name:var(--font-display)] text-5xl mt-2">{category.name}</h1>
          {category.description && (
            <p className="mt-3 text-muted max-w-2xl">{category.description}</p>
          )}
        </div>
        <LocationPicker currentLabel={loc.label} />
      </div>
      <div className="mt-10 grid md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      {!articles.length && (
        <p className="text-muted mt-8">No published stories in this section yet.</p>
      )}
    </div>
  );
}
