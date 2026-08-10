import { cookies, headers } from "next/headers";
import {
  COUNTRY_NAMES,
  countryLabel,
  regionForCountry,
  type AudienceScope,
} from "@/lib/geo/regions";

export const LOC_COOKIE = "mi_loc";

export type LocationMode = "auto" | "manual";

export type ReaderLocation = {
  country: string | null;
  region: string | null;
  city: string | null;
  label: string;
  source: "cookie" | "edge" | "ip" | "gps" | "default";
  /** auto = may be refreshed from geo; manual = user override */
  mode: LocationMode;
};

export function encodeLocation(
  loc: Omit<ReaderLocation, "source"> & { source?: string; mode?: LocationMode },
) {
  const json = JSON.stringify({
    c: loc.country,
    r: loc.region,
    city: loc.city,
    label: loc.label,
    mode: loc.mode || "auto",
    src: loc.source || "cookie",
  });
  const b64 =
    typeof Buffer !== "undefined"
      ? Buffer.from(json, "utf8").toString("base64url")
      : btoa(unescape(encodeURIComponent(json)))
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");
  return b64;
}

export function decodeLocation(raw: string | undefined | null): ReaderLocation | null {
  if (!raw) return null;
  try {
    const jsonStr =
      typeof Buffer !== "undefined"
        ? Buffer.from(raw, "base64url").toString("utf8")
        : decodeURIComponent(escape(atob(raw.replace(/-/g, "+").replace(/_/g, "/"))));
    const json = JSON.parse(jsonStr) as {
      c?: string | null;
      r?: string | null;
      city?: string | null;
      label?: string;
      mode?: string;
      src?: string;
    };
    const country = json.c ? String(json.c).toUpperCase() : null;
    const region = json.r ? String(json.r) : country ? regionForCountry(country)?.slug || null : null;
    const mode: LocationMode = json.mode === "manual" ? "manual" : "auto";
    const source =
      json.src === "edge" || json.src === "ip" || json.src === "gps" || json.src === "default"
        ? json.src
        : "cookie";
    return {
      country,
      region,
      city: json.city || null,
      label: json.label || (country ? countryLabel(country) : "International"),
      source,
      mode,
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
      mode: "auto",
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
    mode: "auto",
  };
}

/** True when we should attempt IP/GPS detection client-side */
export function needsAutoLocate(loc: ReaderLocation): boolean {
  if (loc.mode === "manual") return false;
  return !loc.country;
}

/** Server Components / actions */
export async function getReaderLocation(): Promise<ReaderLocation> {
  const jar = await cookies();
  const fromCookie = decodeLocation(jar.get(LOC_COOKIE)?.value);
  if (fromCookie?.country || fromCookie?.mode === "manual") {
    return fromCookie;
  }
  const h = await headers();
  const edge = locationFromEdgeHeaders(h);
  if (edge.country) return edge;
  // Keep empty auto state so client AutoLocate can resolve via IP/GPS
  return (
    fromCookie || {
      country: null,
      region: null,
      city: null,
      label: "Detecting…",
      source: "default",
      mode: "auto",
    }
  );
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

export function buildLocationFromCountry(opts: {
  country: string;
  city?: string | null;
  mode?: LocationMode;
  source?: ReaderLocation["source"];
}): ReaderLocation {
  const country = opts.country.toUpperCase().slice(0, 2);
  const region = regionForCountry(country)?.slug || null;
  const city = opts.city?.trim() || null;
  return {
    country,
    region,
    city,
    label: city ? `${city}, ${countryLabel(country)}` : countryLabel(country),
    source: opts.source || "ip",
    mode: opts.mode || "auto",
  };
}
