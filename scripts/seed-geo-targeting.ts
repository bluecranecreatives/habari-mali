/**
 * Apply sample geo targeting so local/international desks have demo content.
 * Safe to re-run.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const published = await prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 40,
  });

  let i = 0;
  for (const a of published) {
    if (a.isSyndicated) {
      await prisma.article.update({
        where: { id: a.id },
        data: {
          audienceScope: "INTERNATIONAL",
          localeLabel: "International",
          targetCountriesJson: "[]",
          targetRegionsJson: "[]",
        },
      });
      continue;
    }

    const bucket = i % 4;
    i += 1;
    if (bucket === 0) {
      await prisma.article.update({
        where: { id: a.id },
        data: {
          audienceScope: "NATIONAL",
          localeLabel: "Kenya",
          targetCountriesJson: JSON.stringify(["KE"]),
          targetRegionsJson: JSON.stringify(["east-africa"]),
        },
      });
    } else if (bucket === 1) {
      await prisma.article.update({
        where: { id: a.id },
        data: {
          audienceScope: "REGIONAL",
          localeLabel: "East Africa",
          targetCountriesJson: JSON.stringify(["KE", "UG", "TZ"]),
          targetRegionsJson: JSON.stringify(["east-africa"]),
        },
      });
    } else if (bucket === 2) {
      await prisma.article.update({
        where: { id: a.id },
        data: {
          audienceScope: "NATIONAL",
          localeLabel: "United States",
          targetCountriesJson: JSON.stringify(["US"]),
          targetRegionsJson: JSON.stringify(["north-america"]),
        },
      });
    } else {
      await prisma.article.update({
        where: { id: a.id },
        data: {
          audienceScope: "GLOBAL",
          localeLabel: "Global",
          targetCountriesJson: "[]",
          targetRegionsJson: "[]",
        },
      });
    }
  }

  console.log(JSON.stringify({ updated: published.length }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
