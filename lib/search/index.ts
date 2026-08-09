import { prisma } from "@/lib/db";

export async function searchContent(opts: {
  q: string;
  category?: string;
  from?: string;
  to?: string;
  take?: number;
}) {
  const q = opts.q.trim().toLowerCase();
  const take = opts.take ?? 20;
  if (!q) return { articles: [], authors: [], categories: [], tags: [] };

  const dateFilter =
    opts.from || opts.to
      ? {
          publishedAt: {
            gte: opts.from ? new Date(opts.from) : undefined,
            lte: opts.to ? new Date(opts.to) : undefined,
          },
        }
      : {};

  const articles = await prisma.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      searchText: { contains: q },
      ...(opts.category
        ? { category: { slug: opts.category } }
        : {}),
      ...dateFilter,
    },
    include: {
      author: true,
      category: true,
      tags: { include: { tag: true } },
    },
    orderBy: { publishedAt: "desc" },
    take,
  });

  const authors = await prisma.author.findMany({
    where: {
      OR: [
        { name: { contains: opts.q } },
        { slug: { contains: q } },
        { bio: { contains: opts.q } },
      ],
    },
    take: 10,
  });

  const categories = await prisma.category.findMany({
    where: {
      OR: [{ name: { contains: opts.q } }, { slug: { contains: q } }],
    },
    take: 10,
  });

  const tags = await prisma.tag.findMany({
    where: {
      OR: [{ name: { contains: opts.q } }, { slug: { contains: q } }],
    },
    take: 10,
  });

  return { articles, authors, categories, tags };
}
