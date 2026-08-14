/** Kenya / East Africa public RSS sources for local desk (metadata ingest only). */
export const KENYA_EAST_AFRICA_FEEDS = [
  "https://www.capitalfm.co.ke/news/feed/",
  "https://www.standardmedia.co.ke/rss/kenya.php",
  "https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf",
  "https://news.google.com/rss/search?q=Kenya+(property+OR+%22real+estate%22+OR+housing+OR+investment+OR+NSE+OR+land)+when:7d&hl=en-KE&gl=KE&ceid=KE:en",
];

export const GLOBAL_MARKET_FEEDS = [
  "https://feeds.bbci.co.uk/news/business/rss.xml",
  "https://www.theguardian.com/uk/business/rss",
  "https://www.theguardian.com/money/property/rss",
  "https://news.google.com/rss/search?q=Africa+(property+OR+investment+OR+%22real+estate%22+OR+markets)+when:7d&hl=en&gl=US&ceid=US:en",
];

/** @deprecated use GLOBAL_MARKET_FEEDS */
export const GLOBAL_HEALTH_FEEDS = GLOBAL_MARKET_FEEDS;

const KE_HINTS =
  /\b(kenya|kenyan|nairobi|mombasa|kisumu|nakuru|eldoret|east africa|kampala|uganda|tanzania|rwanda|kilimani|westlands|karen|runda|syokimau)\b/i;

/** Keep Habari Mali desk focused on property, investment, and business coverage. */
const DESK_HINTS =
  /\b(property|real estate|housing|house price|rent|rental|landlord|tenant|mortgage|land|plot|acre|title deed|nse\b|stock|equity|share|bond|etf|investment|investor|fund|private equity|venture|startup|ipo|market|markets|business|economy|gdp|inflation|interest rate|central bank|cbk|treasury|construction|developer|apartment|estate|commercial property|retail|hospitality|tourism revenue|trade|export|import|sacco|pension|insurance|fintech|banking|bank)\b/i;

export function isDeskRelevantItem(input: {
  title: string;
  description?: string;
  url?: string;
}): boolean {
  const title = input.title || "";
  const blob = `${title} ${input.description || ""} ${input.url || ""}`;

  if (
    /\b(football|premier league|afcon|relegation|matatu|ntsa|jaywalking|graft charges|celebrity|gossip)\b/i.test(
      title,
    ) &&
    !DESK_HINTS.test(title)
  ) {
    return false;
  }

  if (
    /business\/rss|money\/property|google\.com\/rss\/search\?q=Kenya\+\(property|google\.com\/rss\/search\?q=Africa\+\(property/i.test(
      input.url || "",
    )
  ) {
    return true;
  }
  return DESK_HINTS.test(blob);
}

/** @deprecated use isDeskRelevantItem */
export const isHealthRelevantItem = isDeskRelevantItem;

export function inferGeoFromItem(input: {
  title: string;
  description?: string;
  sourceName?: string;
  url?: string;
}): {
  audienceScope: "GLOBAL" | "INTERNATIONAL" | "REGIONAL" | "NATIONAL" | "LOCAL";
  countries: string[];
  regions: string[];
  localeLabel: string;
} {
  const blob = `${input.title} ${input.description || ""} ${input.sourceName || ""} ${input.url || ""}`;
  const isKeFeed =
    /standardmedia\.co\.ke|capitalfm\.co\.ke|kenyanews\.go\.ke|allafrica\.com.*kenya|businessdailyafrica|news\.google\.com.*Kenya|gl=KE/i.test(
      input.url || "",
    ) ||
    /kenya|capital fm|standard media|kenya news agency|allafrica|business daily/i.test(input.sourceName || "");

  if (isKeFeed || KE_HINTS.test(blob)) {
    return {
      audienceScope: "NATIONAL",
      countries: ["KE"],
      regions: ["east-africa"],
      localeLabel: "Kenya",
    };
  }

  if (/\b(uganda|kampala|tanzania|dar es salaam|rwanda|kigali|ethiopia|addis)\b/i.test(blob)) {
    return {
      audienceScope: "REGIONAL",
      countries: ["KE", "UG", "TZ", "RW", "ET"],
      regions: ["east-africa"],
      localeLabel: "East Africa",
    };
  }

  return {
    audienceScope: "INTERNATIONAL",
    countries: [],
    regions: [],
    localeLabel: "International",
  };
}
