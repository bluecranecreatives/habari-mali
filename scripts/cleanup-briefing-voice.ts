/**
 * Strip chatbot briefing scaffolding from published article HTML.
 * Safe to re-run.
 */
import { PrismaClient } from "@prisma/client";
import { presentArticleHtml, presentDek } from "../lib/editorial/present";

const prisma = new PrismaClient();

async function main() {
  const articles = await prisma.article.findMany({
    where: { isFiction: false },
    select: { id: true, body: true, subtitle: true, excerpt: true },
  });

  let updated = 0;
  for (const a of articles) {
    const body = presentArticleHtml(a.body);
    const subtitle = presentDek(a.subtitle) || presentDek(a.excerpt) || a.subtitle;
    if (body === a.body && subtitle === a.subtitle) continue;
    await prisma.article.update({
      where: { id: a.id },
      data: { body, subtitle },
    });
    updated += 1;
  }

  console.log(JSON.stringify({ scanned: articles.length, updated }));

  const citations = await prisma.citation.updateMany({
    where: { note: { in: ["Source", "source"] } },
    data: { note: null },
  });
  console.log(JSON.stringify({ citationsCleared: citations.count }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
