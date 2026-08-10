/**
 * Ensure Kenya/East Africa RSS is configured, ingest, geo-tag, and report desk stats.
 * Safe to re-run. Does not republish full source articles — metadata + original briefs only.
 */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_RSS_FEEDS } from "../lib/news/config";
import { inferGeoFromItem } from "../lib/news/geo-tag";
import { runIngestionPipeline } from "../lib/news/ingestion";

const prisma = new PrismaClient();

async function main() {
  await prisma.setting.upsert({
    where: { key: "news.rssFeeds" },
    update: { value: JSON.stringify(DEFAULT_RSS_FEEDS) },
    create: { key: "news.rssFeeds", value: JSON.stringify(DEFAULT_RSS_FEEDS) },
  });
  await prisma.setting.upsert({
    where: { key: "news.enabled" },
    update: { value: "true" },
    create: { key: "news.enabled", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.provider" },
    update: { value: "rss" },
    create: { key: "news.provider", value: "rss" },
  });
  await prisma.setting.upsert({
    where: { key: "news.autoDraft" },
    update: { value: "true" },
    create: { key: "news.autoDraft", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.maxArticles" },
    update: { value: "30" },
    create: { key: "news.maxArticles", value: "30" },
  });

  console.log("Running ingest (global + Kenya/East Africa feeds)…");
  const result = await runIngestionPipeline();
  console.log("Ingest:", result);

  // Backfill geo on syndicated items that look Kenyan but were tagged International
  const syndicated = await prisma.article.findMany({
    where: { isSyndicated: true },
    select: {
      id: true,
      title: true,
      excerpt: true,
      sourceName: true,
      originalSourceUrl: true,
      audienceScope: true,
      targetCountriesJson: true,
    },
  });

  let retagged = 0;
  for (const a of syndicated) {
    const geo = inferGeoFromItem({
      title: a.title,
      description: a.excerpt || undefined,
      sourceName: a.sourceName || undefined,
      url: a.originalSourceUrl || undefined,
    });
    if (geo.localeLabel === "International") continue;
    const alreadyKe =
      a.targetCountriesJson?.includes('"KE"') && a.audienceScope !== "INTERNATIONAL";
    if (alreadyKe) continue;
    await prisma.article.update({
      where: { id: a.id },
      data: {
        audienceScope: geo.audienceScope,
        localeLabel: geo.localeLabel,
        targetCountriesJson: JSON.stringify(geo.countries),
        targetRegionsJson: JSON.stringify(geo.regions),
      },
    });
    retagged += 1;
  }

  const kenyaPublished = await prisma.article.count({
    where: {
      editorialStatus: "PUBLISHED",
      targetCountriesJson: { contains: '"KE"' },
    },
  });
  const kenyaAny = await prisma.article.count({
    where: { targetCountriesJson: { contains: '"KE"' } },
  });

  console.log(
    JSON.stringify(
      {
        retagged,
        kenyaArticles: kenyaAny,
        kenyaPublished,
        tip: "Set edition to Kenya in the header Location picker to see Local desk.",
      },
      null,
      2,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
