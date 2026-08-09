import { prisma } from "@/lib/db";
import { fingerprintTitle, hashUrl, createDraftFromSource } from "@/lib/editorial/workflow";
import { getAIService } from "@/lib/ai";

export type RawNewsItem = {
  externalId?: string;
  title: string;
  description?: string;
  url: string;
  imageUrl?: string;
  publishedAt?: string;
  sourceName: string;
};

export interface NewsProvider {
  fetchHealthNews(query?: string): Promise<RawNewsItem[]>;
}

export class NewsAPIProvider implements NewsProvider {
  constructor(private apiKey: string) {}

  async fetchHealthNews(query = "health OR healthcare OR medicine") {
    const url = new URL("https://newsapi.org/v2/everything");
    url.searchParams.set("q", query);
    url.searchParams.set("language", "en");
    url.searchParams.set("sortBy", "publishedAt");
    url.searchParams.set("pageSize", "20");
    const res = await fetch(url.toString(), {
      headers: { "X-Api-Key": this.apiKey },
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      throw new Error(`NewsAPI error: ${res.status}`);
    }
    const data = (await res.json()) as {
      articles?: {
        title?: string;
        description?: string;
        url?: string;
        urlToImage?: string;
        publishedAt?: string;
        source?: { name?: string };
      }[];
    };
    return (data.articles || [])
      .filter((a) => a.title && a.url)
      .map((a) => ({
        title: a.title!,
        description: a.description || undefined,
        url: a.url!,
        imageUrl: a.urlToImage || undefined,
        publishedAt: a.publishedAt,
        sourceName: a.source?.name || "NewsAPI",
        externalId: a.url,
      }));
  }
}

/** Demo/stub feed when NEWS_API_KEY is unset — clearly synthetic */
export class StubNewsProvider implements NewsProvider {
  async fetchHealthNews() {
    const now = new Date().toISOString();
    return [
      {
        title: "Stub feed: Global vaccine supply chain resilience report",
        description:
          "Illustrative feed item used when NEWS_API_KEY is not configured. Not live news.",
        url: `https://example.com/stub-news/vaccine-supply-${Date.now()}`,
        publishedAt: now,
        sourceName: "MedInsight Stub Feed",
      },
      {
        title: "Stub feed: Digital health interoperability standards update",
        description: "Placeholder item for local pipeline testing.",
        url: `https://example.com/stub-news/interop-${Date.now()}`,
        publishedAt: now,
        sourceName: "MedInsight Stub Feed",
      },
    ];
  }
}

export function getNewsProvider(): NewsProvider {
  const key = process.env.NEWS_API_KEY;
  if (key) return new NewsAPIProvider(key);
  return new StubNewsProvider();
}

export async function runIngestionPipeline() {
  const provider = getNewsProvider();
  const items = await provider.fetchHealthNews();
  const ai = getAIService();
  let imported = 0;
  let drafts = 0;

  let source = await prisma.source.findUnique({ where: { slug: "newsapi" } });
  if (!source) {
    source = await prisma.source.create({
      data: {
        name: process.env.NEWS_API_KEY ? "NewsAPI" : "Stub Feed",
        slug: "newsapi",
        apiProvider: process.env.NEWS_API_KEY ? "newsapi" : "stub",
        credibility: process.env.NEWS_API_KEY ? 70 : 40,
      },
    });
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

  for (const item of items) {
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
          note: "Metadata stored; full article body not scraped/republished",
        }),
        storyClusterId: cluster.id,
      },
    });
    imported += 1;

    if (dup.isDuplicate) continue;

    await createDraftFromSource({
      sourceArticleId: sourceArticle.id,
      authorId: author.id,
    });
    drafts += 1;
  }

  await prisma.scheduledJob.updateMany({
    where: { name: "ingest" },
    data: { lastRunAt: new Date(), lastStatus: `ok:imported=${imported},drafts=${drafts}` },
  });

  return { imported, drafts, totalFetched: items.length };
}
