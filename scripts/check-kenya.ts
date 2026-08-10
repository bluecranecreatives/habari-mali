import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

async function main() {
  const rows = await p.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      targetCountriesJson: { contains: '"KE"' },
    },
    orderBy: { publishedAt: "desc" },
    take: 10,
    select: {
      title: true,
      localeLabel: true,
      audienceScope: true,
      sourceName: true,
      slug: true,
    },
  });
  console.log(JSON.stringify({ count: rows.length, sample: rows }, null, 2));
}

main()
  .finally(() => p.$disconnect());
