/** Kenya / East Africa public RSS sources for local desk (metadata ingest only). */
export const KENYA_EAST_AFRICA_FEEDS = [
  // Working public feeds (verified)
  "https://www.capitalfm.co.ke/news/feed/",
  "https://www.standardmedia.co.ke/rss/kenya.php",
  "https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf",
  "https://www.afro.who.int/rss.xml",
  "https://healthpolicy-watch.news/feed/",
  // Google News Kenya health (metadata + link out only)
  "https://news.google.com/rss/search?q=Kenya+health+OR+Nairobi+hospital+OR+%22Ministry+of+Health%22+Kenya&hl=en-KE&gl=KE&ceid=KE:en",
];

export const GLOBAL_HEALTH_FEEDS = [
  "https://www.theguardian.com/society/health/rss",
  "https://www.who.int/rss-feeds/news-english.xml",
  "https://feeds.bbci.co.uk/news/health/rss.xml",
  "https://www.sciencedaily.com/rss/health_medicine.xml",
  "https://medicalxpress.com/rss-feed/",
];

const KE_HINTS =
  /\b(kenya|kenyan|nairobi|mombasa|kisumu|nakuru|eldoret|mo\.?h\.?kenya|ministry of health kenya|knh|kenyatta|east africa|kampala|uganda|tanzania|rwanda)\b/i;

/** Keep MedInsight desk focused on health / public-health adjacent coverage. */
const HEALTH_HINTS =
  /\b(health|healthcare|hospital|clinic|doctor|physician|nurse|patient|disease|outbreak|epidemic|pandemic|vaccine|vaccinat|malaria|hiv|tb\b|tuberculosis|covid|cholera|medical|medicine|pharma|drug|ministry of health|sha\b|nhif|who\b|public health|wellness|mental health|nutrition|surgery|cancer|maternal|child health|sanitation|water.?borne|ambulance|icu|mortality|morbidity|clinical|biotech|genomic)\b/i;

export function isHealthRelevantItem(input: {
  title: string;
  description?: string;
  url?: string;
}): boolean {
  const title = input.title || "";
  const blob = `${title} ${input.description || ""} ${input.url || ""}`;

  // Strong non-health national desk noise — exclude unless the TITLE itself is health-related
  if (
    /\b(football|premier league|afcon|relegation|matatu|ntsa|jaywalking|stock exchange|etf|nse\b|graft charges|election|parliament)\b/i.test(
      title,
    ) &&
    !HEALTH_HINTS.test(title)
  ) {
    return false;
  }

  // Dedicated health feeds / Google health query — always keep
  if (
    /society\/health|health_medicine|medicalxpress|who\.int|afro\.who|healthpolicy-watch|health\.go\.ke|google\.com\/rss\/search\?q=Kenya\+health/i.test(
      input.url || "",
    )
  ) {
    return true;
  }
  return HEALTH_HINTS.test(blob);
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
  const isKeFeed =
    /standardmedia\.co\.ke|capitalfm\.co\.ke|kenyanews\.go\.ke|allafrica\.com.*kenya|reliefweb\.int.*ken|news\.google\.com.*Kenya|gl=KE/i.test(
      input.url || "",
    ) ||
    /kenya|capital fm|standard media|kenya news agency|allafrica/i.test(input.sourceName || "");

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

  // WHO AFRO often regional — tag East Africa when AFRO host
  if (/afro\.who\.int/i.test(input.url || "") || /WHO Regional Office for Africa/i.test(input.sourceName || "")) {
    return {
      audienceScope: "REGIONAL",
      countries: ["KE", "UG", "TZ", "RW", "ET", "NG", "ZA"],
      regions: ["east-africa", "west-africa", "southern-africa"],
      localeLabel: "Africa",
    };
  }

  return {
    audienceScope: "INTERNATIONAL",
    countries: [],
    regions: [],
    localeLabel: "International",
  };
}
