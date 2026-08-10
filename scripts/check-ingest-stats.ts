import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

async function main() {
  const review = await p.article.count({
    where: {
      editorialStatus: { in: ["AI_REVIEW", "FACT_CHECK", "EDITOR_REVIEW", "DRAFT", "APPROVED"] },
    },
  });
  const published = await p.article.count({ where: { editorialStatus: "PUBLISHED" } });
  const sourceArticles = await p.sourceArticle.count();
  const latest = await p.article.findMany({
    where: { aiAssisted: true },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { title: true, editorialStatus: true, createdAt: true },
  });
  const job = await p.scheduledJob.findUnique({ where: { name: "ingest" } });
  console.log(
    JSON.stringify(
      { review, published, sourceArticles, latest, jobStatus: job?.lastStatus, lastRunAt: job?.lastRunAt },
      null,
      2,
    ),
  );
}

main()
  .catch(console.error)
  .finally(() => p.$disconnect());
