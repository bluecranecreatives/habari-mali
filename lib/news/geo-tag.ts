import { countryLabel, regionForCountry } from "@/lib/geo/regions";

function googleNewsDeskFeed(place: string, gl: string) {
  const q = `${place} (property OR "real estate" OR housing OR investment OR markets OR business)`;
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:7d&hl=en&gl=${gl}&ceid=${gl}:en`;
}

/** Kenya / East Africa public RSS sources for local desk (metadata ingest only). */
export const KENYA_EAST_AFRICA_FEEDS = [
  "https://www.capitalfm.co.ke/news/feed/",
  "https://www.standardmedia.co.ke/rss/kenya.php",
  "https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf",
  googleNewsDeskFeed("Kenya", "KE"),
];

export const GLOBAL_MARKET_FEEDS = [
  "https://feeds.bbci.co.uk/news/business/rss.xml",
  "https://www.theguardian.com/uk/business/rss",
  "https://www.theguardian.com/money/property/rss",
  googleNewsDeskFeed("Africa", "US"),
];

/** National desks so a reader in NG/US/GB/AE/… gets a local mix, not only Kenya. */
export const REGIONAL_MARKET_FEEDS = [
  googleNewsDeskFeed("Nigeria", "NG"),
  googleNewsDeskFeed("South Africa", "ZA"),
  googleNewsDeskFeed("United States", "US"),
  googleNewsDeskFeed("United Kingdom", "GB"),
  googleNewsDeskFeed("United Arab Emirates OR Dubai", "AE"),
  googleNewsDeskFeed("India", "IN"),
  googleNewsDeskFeed("France", "FR"),
];

function zipFeeds(...groups: string[][]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const max = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < max; i += 1) {
    for (const group of groups) {
      const url = group[i];
      if (url && !seen.has(url)) {
        seen.add(url);
        out.push(url);
      }
    }
  }
  return out;
}

/** Round-robin Kenya + international wires + other national desks. */
export const DEFAULT_RSS_FEEDS = zipFeeds(
  KENYA_EAST_AFRICA_FEEDS,
  GLOBAL_MARKET_FEEDS,
  REGIONAL_MARKET_FEEDS,
);

/** @deprecated use GLOBAL_MARKET_FEEDS */
export const GLOBAL_HEALTH_FEEDS = GLOBAL_MARKET_FEEDS;

const KE_HINTS =
  /\b(kenya|kenyan|nairobi|mombasa|kisumu|nakuru|eldoret|kilimani|westlands|karen|runda|syokimau)\b/i;

const NATIONAL_HINTS: { re: RegExp; code: string }[] = [
  { re: /\b(nigeria|nigerian|lagos|abuja)\b/i, code: "NG" },
  { re: /\b(south africa|south african|johannesburg|cape town|\bjse\b)\b/i, code: "ZA" },
  { re: /\b(uganda|kampala)\b/i, code: "UG" },
  { re: /\b(tanzania|dar es salaam)\b/i, code: "TZ" },
  { re: /\b(rwanda|kigali)\b/i, code: "RW" },
  { re: /\b(ethiopia|addis ababa)\b/i, code: "ET" },
  { re: /\b(ghana|accra)\b/i, code: "GH" },
  { re: /\b(dubai|abu dhabi|\buae\b|united arab emirates)\b/i, code: "AE" },
  { re: /\b(india|mumbai|delhi|\brbi\b)\b/i, code: "IN" },
  { re: /\b(france|paris|french)\b/i, code: "FR" },
];

const EAST_AFRICA_HINTS = /\b(east africa|kampala|uganda|tanzania|rwanda|ethiopia|addis)\b/i;

/** Keep Habari Mali desk focused on property, investment, and business coverage. */
const DESK_HINTS =
  /\b(property|real estate|housing|house price|rent|rental|landlord|tenant|mortgage|land|plot|acre|title deed|nse\b|stocks?|equit(?:y|ies)|shares?|bonds?|etf|investment|investor|funds?|private equity|venture|startup|ipo|market|markets|business|economy|gdp|inflation|interest rate|central bank|cbk|treasury|construction|developers?|apartments?|estate|commercial property|retail|hospitality|tourism revenue|trade|export|import|sacco|pensions?|insurance|fintech|banking|bank)\b/i;

export function isDeskRelevantItem(input: {
  title: string;
  description?: string;
  url?: string;
  feedUrl?: string;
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
    /business\/rss|money\/property|google\.com\/rss\/search\?q=.*(property|real\+estate|housing|investment|markets|business)/i.test(
      input.feedUrl || input.url || "",
    )
  ) {
    return true;
  }
  return DESK_HINTS.test(blob);
}

/** @deprecated use isDeskRelevantItem */
export const isHealthRelevantItem = isDeskRelevantItem;

function nationalFor(code: string) {
  const region = regionForCountry(code);
  return {
    audienceScope: "NATIONAL" as const,
    countries: [code],
    regions: region ? [region.slug] : [],
    localeLabel: countryLabel(code),
  };
}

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
  const url = input.url || "";

  const isKeFeed =
    /standardmedia\.co\.ke|capitalfm\.co\.ke|kenyanews\.go\.ke|allafrica\.com.*kenya|businessdailyafrica|news\.google\.com.*Kenya|[?&]gl=KE\b/i.test(
      url,
    ) ||
    /capital fm|standard media|kenya news agency|business daily africa/i.test(input.sourceName || "");

  if (isKeFeed || KE_HINTS.test(blob)) {
    return nationalFor("KE");
  }

  const googleGl = /news\.google\.com/i.test(url) ? /[?&]gl=([A-Z]{2})/i.exec(url)?.[1]?.toUpperCase() : undefined;
  if (googleGl && googleGl !== "US") {
    // US gl is also used for the pan-Africa query — don't treat that as a US desk.
    if (!/q=Africa\b/i.test(url)) {
      return nationalFor(googleGl);
    }
  }
  if (googleGl === "US" && /United\+States|United%20States/i.test(url)) {
    return nationalFor("US");
  }

  if (EAST_AFRICA_HINTS.test(blob) && !KE_HINTS.test(blob)) {
    return {
      audienceScope: "REGIONAL",
      countries: ["KE", "UG", "TZ", "RW", "ET"],
      regions: ["east-africa"],
      localeLabel: "East Africa",
    };
  }

  for (const hint of NATIONAL_HINTS) {
    if (hint.re.test(blob)) return nationalFor(hint.code);
  }

  // BBC / Guardian default to international so every edition still gets a world mix.
  return {
    audienceScope: "INTERNATIONAL",
    countries: [],
    regions: [],
    localeLabel: "International",
  };
}
