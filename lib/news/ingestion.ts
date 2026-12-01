import { prisma } from "@/lib/db";
import { fingerprintTitle, hashUrl, createDraftFromSource } from "@/lib/editorial/workflow";
import { getAIService } from "@/lib/ai";
import { getNewsApiConfig } from "@/lib/news/config";
import { isHealthRelevantItem } from "@/lib/news/geo-tag";
import { fetchArticleText, resolveGoogleNews } from "@/lib/news/reader";
import { resolveNewsProvider } from "@/lib/news/providers";
import type { NewsProvider, RawNewsItem } from "@/lib/news/types";

export type { NewsProvider, RawNewsItem };

/** Keep the 4-call draft writer within a bounded AI budget per run. */
const MAX_DRAFTS_PER_RUN = 8;

export async function runIngestionPipeline() {
  const config = await getNewsApiConfig();
  if (!config.enabled) {
    await prisma.scheduledJob.updateMany({
      where: { name: "ingest" },
      data: { lastRunAt: new Date(), lastStatus: "skipped:disabled-by-admin" },
    });
    return { imported: 0, drafts: 0, totalFetched: 0, skipped: true as const, reason: "disabled" };
  }

  const resolved = resolveNewsProvider(config);
  const fetched = await resolved.provider.fetchHealthNews(config.query);
  const items = fetched.filter((item) =>
    isHealthRelevantItem({
      title: item.title,
      description: item.description,
      url: item.url,
      feedUrl: item.feedUrl,
    }),
  );
  const ai = await getAIService();
  let imported = 0;
  let drafts = 0;
  let skippedThin = 0;
  let skippedCap = 0;

  let source = await prisma.source.findUnique({ where: { slug: resolved.slug } });
  if (!source) {
    source = await prisma.source.create({
      data: {
        name: resolved.label,
        slug: resolved.slug,
        apiProvider: config.provider,
        credibility: resolved.credibility,
        isApproved: true,
        notes: "Managed via Admin → Sources / API controls",
      },
    });
  } else {
    source = await prisma.source.update({
      where: { id: source.id },
      data: {
        name: resolved.label,
        credibility: Math.max(source.credibility, resolved.credibility),
        apiProvider: config.provider,
        isApproved: true,
      },
    });
  }

  if (source.credibility < config.minCredibility || !source.isApproved) {
    await prisma.scheduledJob.updateMany({
      where: { name: "ingest" },
      data: {
        lastRunAt: new Date(),
        lastStatus: `skipped:credibility=${source.credibility}<${config.minCredibility}`,
      },
    });
    return {
      imported: 0,
      drafts: 0,
      totalFetched: items.length,
      skipped: true as const,
      reason: "credibility",
    };
  }

  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst());
  if (!author) throw new Error("No author configured for ingestion");

  const recent = await prisma.article.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  for (const item of items.slice(0, config.maxArticles)) {
    const urlHash = hashUrl(item.url);
    const existing = await prisma.sourceArticle.findUnique({ where: { urlHash } });
    if (existing) continue;

    const dup = await ai.detectDuplicate({
      title: item.title,
      candidates: recent,
    });

    const fp = fingerprintTitle(item.title);
    let cluster = await prisma.storyCluster.findUnique({ where: { fingerprint: fp } });
    if (!cluster) {
      cluster = await prisma.storyCluster.create({
        data: {
          title: item.title,
          fingerprint: fp,
          summary: item.description,
        },
      });
    }

    const sourceArticle = await prisma.sourceArticle.create({
      data: {
        sourceId: source.id,
        externalId: item.externalId,
        url: item.url,
        urlHash,
        title: item.title,
        description: item.description,
        imageUrl: item.imageUrl,
        publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
        rawPayload: JSON.stringify({
          attributionOnly: true,
          provider: config.provider,
          note: "Metadata stored; full article body not scraped/republished",
        }),
        storyClusterId: cluster.id,
      },
    });
    imported += 1;

    if (dup.isDuplicate || !config.autoDraft) continue;

    // Wire feeds only carry a teaser; read the story page so the brief has substance.
    // Google News links are wrappers — resolve them to the publisher first.
    let sourceText = sourceArticle.description || "";
    if (sourceText.length < 900) {
      const resolved = await resolveGoogleNews(item.url);
      const fullText = await fetchArticleText(resolved);
      const patch: { url?: string; description?: string } = {};
      if (resolved !== item.url) patch.url = resolved;
      if (fullText) patch.description = fullText.slice(0, 12000);
      if (Object.keys(patch).length) {
        await prisma.sourceArticle.update({ where: { id: sourceArticle.id }, data: patch });
        sourceText = patch.description || sourceText;
      }
    }

    // A headline-sized stub is not worth a page; wait for the next refresh
    if (sourceText.length < 500) {
      skippedThin += 1;
      continue;
    }

    if (drafts >= MAX_DRAFTS_PER_RUN) {
      skippedCap += 1;
      continue;
    }

    await createDraftFromSource({
      sourceArticleId: sourceArticle.id,
      authorId: author.id,
    });
    drafts += 1;
  }

  await prisma.scheduledJob.updateMany({
    where: { name: "ingest" },
    data: {
      lastRunAt: new Date(),
      lastStatus: `ok:provider=${config.provider},imported=${imported},drafts=${drafts},skippedThin=${skippedThin},skippedCap=${skippedCap}`,
    },
  });

  const stale = await prisma.article.findMany({
    where: {
      subtitle: { contains: "Habari Mali briefing: what happened" },
      excerpt: { not: null },
    },
    select: { id: true, excerpt: true },
    take: 100,
  });
  for (const a of stale) {
    const next = (a.excerpt || "").replace(/\s+/g, " ").trim().slice(0, 168);
    if (!next) continue;
    await prisma.article.update({ where: { id: a.id }, data: { subtitle: next } });
  }

  return {
    imported,
    drafts,
    totalFetched: items.length,
    provider: config.provider,
    skipped: false as const,
  };
}
