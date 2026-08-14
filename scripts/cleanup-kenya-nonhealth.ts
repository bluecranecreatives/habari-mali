/**
 * Unpublish non-health Kenya items that slipped in from general national feeds.
 */
import { PrismaClient } from "@prisma/client";
import { isHealthRelevantItem } from "../lib/news/geo-tag";

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.article.findMany({
    where: {
      isSyndicated: true,
      targetCountriesJson: { contains: '"KE"' },
      editorialStatus: "PUBLISHED",
    },
    select: {
      id: true,
      title: true,
      excerpt: true,
      originalSourceUrl: true,
    },
  });

  let unpublished = 0;
  for (const a of rows) {
    const ok = isHealthRelevantItem({
      title: a.title,
      description: a.excerpt || undefined,
      url: a.originalSourceUrl || undefined,
    });
    if (ok) continue;
    await prisma.article.update({
      where: { id: a.id },
      data: {
        editorialStatus: "REJECTED",
        editorialNotes: "Auto-rejected: not property/investment/business-relevant for Habari Mali desk",
      },
    });
    unpublished += 1;
  }

  const remaining = await prisma.article.count({
    where: {
      editorialStatus: "PUBLISHED",
      targetCountriesJson: { contains: '"KE"' },
    },
  });

  console.log(JSON.stringify({ scanned: rows.length, unpublished, kenyaHealthPublished: remaining }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
