export type AudienceScope =
  | "GLOBAL"
  | "INTERNATIONAL"
  | "REGIONAL"
  | "NATIONAL"
  | "LOCAL";

export type GeoRegion = {
  slug: string;
  name: string;
  countries: string[];
};

/** Editorial region packs for targeting + reader picker */
export const GEO_REGIONS: GeoRegion[] = [
  {
    slug: "east-africa",
    name: "East Africa",
    countries: ["KE", "UG", "TZ", "RW", "ET", "SS"],
  },
  {
    slug: "west-africa",
    name: "West Africa",
    countries: ["NG", "GH", "SN", "CI", "ML"],
  },
  {
    slug: "southern-africa",
    name: "Southern Africa",
    countries: ["ZA", "ZW", "BW", "NA", "MZ"],
  },
  {
    slug: "north-america",
    name: "North America",
    countries: ["US", "CA", "MX"],
  },
  {
    slug: "latin-america",
    name: "Latin America",
    countries: ["BR", "AR", "CL", "CO", "PE"],
  },
  {
    slug: "eu",
    name: "Europe",
    countries: ["GB", "DE", "FR", "IT", "ES", "NL", "SE", "PL", "IE"],
  },
  {
    slug: "mena",
    name: "Middle East & North Africa",
    countries: ["AE", "SA", "EG", "MA", "QA", "IL", "JO"],
  },
  {
    slug: "south-asia",
    name: "South Asia",
    countries: ["IN", "PK", "BD", "LK"],
  },
  {
    slug: "east-asia",
    name: "East Asia",
    countries: ["CN", "JP", "KR", "TW", "HK"],
  },
  {
    slug: "southeast-asia",
    name: "Southeast Asia",
    countries: ["SG", "MY", "ID", "TH", "PH", "VN"],
  },
  {
    slug: "oceania",
    name: "Oceania",
    countries: ["AU", "NZ"],
  },
];

export const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  KE: "Kenya",
  NG: "Nigeria",
  ZA: "South Africa",
  IN: "India",
  AE: "United Arab Emirates",
  CA: "Canada",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  BR: "Brazil",
  JP: "Japan",
  SG: "Singapore",
  EG: "Egypt",
  GH: "Ghana",
  UG: "Uganda",
  TZ: "Tanzania",
  RW: "Rwanda",
  ET: "Ethiopia",
  CN: "China",
  KR: "South Korea",
  MX: "Mexico",
  SE: "Sweden",
  NL: "Netherlands",
  IE: "Ireland",
  PL: "Poland",
  IT: "Italy",
  ES: "Spain",
  SA: "Saudi Arabia",
  QA: "Qatar",
  MA: "Morocco",
  PK: "Pakistan",
  BD: "Bangladesh",
  MY: "Malaysia",
  ID: "Indonesia",
  TH: "Thailand",
  PH: "Philippines",
  VN: "Vietnam",
  NZ: "New Zealand",
  AR: "Argentina",
  CL: "Chile",
  CO: "Colombia",
  PE: "Peru",
  ZW: "Zimbabwe",
  BW: "Botswana",
  NA: "Namibia",
  MZ: "Mozambique",
  SN: "Senegal",
  CI: "Côte d'Ivoire",
  ML: "Mali",
  SS: "South Sudan",
  IL: "Israel",
  JO: "Jordan",
  LK: "Sri Lanka",
  TW: "Taiwan",
  HK: "Hong Kong",
};

export const AUDIENCE_SCOPES: { id: AudienceScope; label: string; help: string }[] = [
  { id: "GLOBAL", label: "Global", help: "Visible to every reader" },
  {
    id: "INTERNATIONAL",
    label: "International desk",
    help: "World affairs — shown internationally, not location-restricted",
  },
  {
    id: "REGIONAL",
    label: "Regional",
    help: "Target one or more regions (e.g. East Africa, EU)",
  },
  {
    id: "NATIONAL",
    label: "National",
    help: "Target specific countries",
  },
  {
    id: "LOCAL",
    label: "Local",
    help: "Country + optional city focus for hyperlocal news/blogs",
  },
];

export function regionForCountry(countryCode: string): GeoRegion | undefined {
  const c = countryCode.toUpperCase();
  return GEO_REGIONS.find((r) => r.countries.includes(c));
}

export function countryLabel(code: string) {
  return COUNTRY_NAMES[code.toUpperCase()] || code.toUpperCase();
}

export function parseJsonStringArray(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw || "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.map((x) => String(x).trim()).filter(Boolean);
  } catch {
    return [];
  }
}
