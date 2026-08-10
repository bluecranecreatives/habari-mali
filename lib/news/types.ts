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
