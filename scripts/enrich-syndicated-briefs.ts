/**
 * Enrich existing syndicated articles with richer on-site briefings
 * and Continue-on-MedInsight relations.
 */
import { PrismaClient } from "@prisma/client";
import { StubProvider } from "../lib/ai/stub";
import { readingTimeMinutes } from "../lib/utils";

const prisma = new PrismaClient();
const ai = new StubProvider();

async function main() {
  const articles = await prisma.article.findMany({
    where: {
      OR: [{ isSyndicated: true }, { originalSourceUrl: { not: null } }],
    },
    take: 40,
    orderBy: { updatedAt: "desc" },
  });

  let updated = 0;
  for (const article of articles) {
    if (!article.originalSourceUrl) continue;
    const generated = await ai.generateArticle({
      headline: article.title,
      sourceSummary: article.excerpt || article.subtitle || article.title,
      sourceUrl: article.originalSourceUrl,
    });
    const plain = generated.body.replace(/<[^>]+>/g, " ");
    await prisma.article.update({
      where: { id: article.id },
      data: {
        subtitle: generated.subtitle,
        body: generated.body,
        excerpt: generated.excerpt,
        readingTimeMinutes: readingTimeMinutes(plain),
        searchText: `${article.title} ${generated.subtitle} ${plain}`.toLowerCase(),
      },
    });

    const related = await prisma.article.findMany({
      where: {
        editorialStatus: "PUBLISHED",
        NOT: { id: article.id },
        OR: [
          { isSyndicated: false },
          { category: { slug: { in: ["blog", "explainers", "opinion"] } } },
          { contentType: { in: ["EDUCATIONAL", "EXPLAINER", "OPINION"] } },
          { categoryId: article.categoryId },
        ],
      },
      orderBy: [{ isSyndicated: "asc" }, { publishedAt: "desc" }],
      take: 4,
      select: { id: true },
    });
    for (const r of related) {
      await prisma.articleRelation.upsert({
        where: { fromId_toId: { fromId: article.id, toId: r.id } },
        update: {},
        create: { fromId: article.id, toId: r.id },
      });
    }
    updated += 1;
  }

  console.log(JSON.stringify({ scanned: articles.length, updated }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
