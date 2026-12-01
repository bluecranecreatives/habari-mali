import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories, authors, tags] = await Promise.all([
    prisma.article.findMany({
      where: { editorialStatus: "PUBLISHED" },
      select: { slug: true, updatedAt: true, featuredImageUrl: true },
    }),
    prisma.category.findMany({
      where: { articles: { some: { editorialStatus: "PUBLISHED" } } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.author.findMany({
      where: { articles: { some: { editorialStatus: "PUBLISHED" } } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.tag.findMany({
      where: { articles: { some: { article: { editorialStatus: "PUBLISHED" } } } },
      select: { slug: true },
    }),
  ]);

  const now = new Date();
  const hasBlog =
    (await prisma.article.count({
      where: {
        editorialStatus: "PUBLISHED",
        OR: [
          { isFiction: true },
          { contentType: { in: ["EXPLAINER", "EDUCATIONAL"] } },
          { category: { slug: { in: ["blog", "explainers"] } } },
        ],
      },
    })) > 0;
  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: siteUrl("/news"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    ...(hasBlog ? [{ url: siteUrl("/blog"), lastModified: now, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    { url: siteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: siteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: siteUrl("/directory"), changeFrequency: "weekly", priority: 0.6 },
    { url: siteUrl("/newsletter"), changeFrequency: "monthly", priority: 0.5 },
    { url: siteUrl("/plus"), changeFrequency: "monthly", priority: 0.4 },
    ...articles.map((a) => ({
      url: siteUrl(`/article/${a.slug}`),
      lastModified: a.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
      images: a.featuredImageUrl
        ? [a.featuredImageUrl.startsWith("http") ? a.featuredImageUrl : siteUrl(a.featuredImageUrl)]
        : undefined,
    })),
    ...categories.map((c) => ({
      url: siteUrl(`/category/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...authors.map((a) => ({
      url: siteUrl(`/author/${a.slug}`),
      lastModified: a.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...tags.map((t) => ({
      url: siteUrl(`/topic/${t.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];
}
