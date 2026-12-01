import type { RawNewsItem, NewsProvider } from "@/lib/news/types";
import { runScans } from "@/lib/news/scanners";
import { SCAN_PROFILE } from "@/lib/news/scan-profile";
import type { NewsApiConfig } from "@/lib/news/config";

export class GuardianProvider implements NewsProvider {
  constructor(
    private apiKey: string,
    private query: string,
    private pageSize: number,
  ) {}

  async fetchHealthNews(query?: string): Promise<RawNewsItem[]> {
    const q = query || this.query || "property OR investment OR \"real estate\" OR markets OR business";
    const url = new URL("https://content.guardianapis.com/search");
    url.searchParams.set("q", q);
    url.searchParams.set("section", "society");
    url.searchParams.set("tag", "society/health|society/nhs|science/medicine|world/global-health");
    url.searchParams.set("show-fields", "trailText,thumbnail,byline");
    url.searchParams.set("page-size", String(Math.min(50, this.pageSize)));
    url.searchParams.set("order-by", "newest");
    url.searchParams.set("api-key", this.apiKey);

    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) {
      throw new Error(`Guardian API error: ${res.status}`);
    }
    const data = (await res.json()) as {
      response?: {
        results?: {
          id?: string;
          webTitle?: string;
          webUrl?: string;
          webPublicationDate?: string;
          fields?: { trailText?: string; thumbnail?: string };
        }[];
      };
    };

    return (data.response?.results || [])
      .filter((r) => r.webTitle && r.webUrl)
      .map((r) => ({
        title: r.webTitle!,
        description: r.fields?.trailText,
        url: r.webUrl!,
        imageUrl: r.fields?.thumbnail,
        publishedAt: r.webPublicationDate,
        sourceName: "The Guardian",
        externalId: r.id || r.webUrl,
      }));
  }
}

export class RssNewsProvider implements NewsProvider {
  constructor(
    private feeds: string[],
    private maxArticles: number,
  ) {}

  async fetchHealthNews(): Promise<RawNewsItem[]> {
    return runScans(SCAN_PROFILE, this.feeds, this.maxArticles);
  }
}

export class NewsAPIProvider implements NewsProvider {
  constructor(
    private apiKey: string,
    private query: string,
    private pageSize: number,
  ) {}

  async fetchHealthNews(query?: string) {
    const url = new URL("https://newsapi.org/v2/everything");
    url.searchParams.set("q", query || this.query);
    url.searchParams.set("language", "en");
    url.searchParams.set("sortBy", "publishedAt");
    url.searchParams.set("pageSize", String(Math.min(50, this.pageSize)));
    const res = await fetch(url.toString(), {
      headers: { "X-Api-Key": this.apiKey },
      next: { revalidate: 0 },
    });
    if (!res.ok) throw new Error(`NewsAPI error: ${res.status}`);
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

export class StubNewsProvider implements NewsProvider {
  async fetchHealthNews() {
    const now = new Date().toISOString();
    return [
      {
        title: "Stub feed: Nairobi industrial rents hold as logistics parks fill",
        description: "Illustrative feed item used when no live provider is configured.",
        url: `https://example.com/stub-news/logistics-rents-${Date.now()}`,
        publishedAt: now,
        sourceName: "Habari Mali Stub Feed",
      },
    ];
  }
}

export function resolveNewsProvider(config: NewsApiConfig): {
  provider: NewsProvider;
  label: string;
  slug: string;
  credibility: number;
} {
  if (config.provider === "guardian" && config.guardianApiKey) {
    return {
      provider: new GuardianProvider(config.guardianApiKey, config.query, config.maxArticles),
      label: "The Guardian Open Platform",
      slug: "guardian",
      credibility: 85,
    };
  }
  if (config.provider === "newsapi" && config.newsApiKey) {
    return {
      provider: new NewsAPIProvider(config.newsApiKey, config.query, config.maxArticles),
      label: "NewsAPI",
      slug: "newsapi",
      credibility: 70,
    };
  }
  if (config.provider === "rss" || (config.provider === "guardian" && !config.guardianApiKey)) {
    return {
      provider: new RssNewsProvider(config.rssFeeds, config.maxArticles),
      label: "Markets multi-source desk",
      slug: "markets-desk",
      credibility: 75,
    };
  }
  if (config.provider === "newsapi" && !config.newsApiKey) {
    return {
      provider: new RssNewsProvider(config.rssFeeds, config.maxArticles),
      label: "Markets multi-source desk (NewsAPI key missing)",
      slug: "markets-desk",
      credibility: 75,
    };
  }
  return {
    provider: new StubNewsProvider(),
    label: "Stub Feed",
    slug: "stub",
    credibility: 20,
  };
}
