import type { ScanProfile } from "@/lib/news/scanners";

export const SCAN_PROFILE: ScanProfile = {
  brand: "Habari Mali",
  aggregatorQuery: "Africa business news",
  gdeltQuery:
    '("African economy" OR "fintech Africa" OR "African markets" OR "banking" OR "inflation" OR "trade") sourcelang:english',
  extraFeeds: [
    "https://nairametrics.com/feed/",
    "https://techcabal.com/feed/",
    "https://www.capitalfm.co.ke/business/feed/",
    "https://www.investing.com/rss/news.rss",
  ],
  places: ["Nairobi", "Lagos", "Johannesburg", "Accra", "London", "New York"],
};
