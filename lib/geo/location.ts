import { cookies, headers } from "next/headers";
import {
  COUNTRY_NAMES,
  countryLabel,
  regionForCountry,
  type AudienceScope,
} from "@/lib/geo/regions";

export const LOC_COOKIE = "mi_loc";

export type ReaderLocation = {
  country: string | null;
  region: string | null;
  city: string | null;
  label: string;
  source: "cookie" | "edge" | "default";
};

export function encodeLocation(loc: Omit<ReaderLocation, "source"> & { source?: string }) {
  return Buffer.from(
    JSON.stringify({
      c: loc.country,
      r: loc.region,
      city: loc.city,
      label: loc.label,
    }),
    "utf8",
  ).toString("base64url");
}

export function decodeLocation(raw: string | undefined | null): ReaderLocation | null {
  if (!raw) return null;
  try {
    const json = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as {
      c?: string | null;
      r?: string | null;
      city?: string | null;
      label?: string;
    };
    const country = json.c ? String(json.c).toUpperCase() : null;
    const region = json.r ? String(json.r) : country ? regionForCountry(country)?.slug || null : null;
    return {
      country,
      region,
      city: json.city || null,
      label: json.label || (country ? countryLabel(country) : "International"),
      source: "cookie",
    };
  } catch {
    return null;
  }
}

export function locationFromEdgeHeaders(h: Headers): ReaderLocation {
  const country = (
    h.get("x-vercel-ip-country") ||
    h.get("cf-ipcountry") ||
    h.get("x-country-code") ||
    ""
  )
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 2);

  if (!country || country === "XX" || country === "T1") {
    return {
      country: null,
      region: null,
      city: null,
      label: "International",
      source: "default",
    };
  }

  const region = regionForCountry(country)?.slug || null;
  const city = h.get("x-vercel-ip-city") || h.get("cf-ipcity") || null;
  return {
    country,
    region,
    city: city ? decodeURIComponent(city) : null,
    label: countryLabel(country),
    source: "edge",
  };
}

/** Server Components / actions */
export async function getReaderLocation(): Promise<ReaderLocation> {
  const jar = await cookies();
  const fromCookie = decodeLocation(jar.get(LOC_COOKIE)?.value);
  if (fromCookie) return fromCookie;
  const h = await headers();
  return locationFromEdgeHeaders(h);
}

export function isLocalMatch(
  article: {
    audienceScope: string;
    targetCountriesJson?: string | null;
    targetRegionsJson?: string | null;
    targetCitiesJson?: string | null;
  },
  loc: ReaderLocation,
): boolean {
  const scope = (article.audienceScope || "GLOBAL") as AudienceScope;
  if (scope === "GLOBAL" || scope === "INTERNATIONAL") return false;

  const countries = parseSafe(article.targetCountriesJson);
  const regions = parseSafe(article.targetRegionsJson);
  const cities = parseSafe(article.targetCitiesJson);

  if (loc.country && countries.map((c) => c.toUpperCase()).includes(loc.country)) {
    if (scope === "LOCAL" && loc.city && cities.length) {
      return cities.some((c) => c.toLowerCase() === loc.city!.toLowerCase());
    }
    return true;
  }
  if (loc.region && regions.includes(loc.region)) return true;
  return false;
}

function parseSafe(raw?: string | null) {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function popularCountries() {
  return Object.entries(COUNTRY_NAMES)
    .slice(0, 24)
    .map(([code, name]) => ({ code, name }));
}
