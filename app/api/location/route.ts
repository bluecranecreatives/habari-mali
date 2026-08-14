import { NextResponse } from "next/server";
import {
  LOC_COOKIE,
  buildLocationFromCountry,
  encodeLocation,
  locationFromEdgeHeaders,
} from "@/lib/geo/location";
import { countryLabel, regionForCountry } from "@/lib/geo/regions";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

type IpLookup = { country?: string; city?: string | null };

async function lookupIp(ip: string): Promise<IpLookup | null> {
  if (!ip || ip === "unknown" || ip === "127.0.0.1" || ip === "::1") return null;
  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      headers: { "User-Agent": "HabariMali/1.0" },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      country_code?: string;
      city?: string;
      error?: boolean;
    };
    if (data.error || !data.country_code) return null;
    return { country: data.country_code, city: data.city || null };
  } catch {
    return null;
  }
}

async function lookupSelf(): Promise<IpLookup | null> {
  try {
    const res = await fetch("https://ipapi.co/json/", {
      headers: { "User-Agent": "HabariMali/1.0" },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      country_code?: string;
      city?: string;
      error?: boolean;
    };
    if (data.error || !data.country_code) return null;
    return { country: data.country_code, city: data.city || null };
  } catch {
    return null;
  }
}

async function reverseGeocode(lat: number, lon: number): Promise<IpLookup | null> {
  try {
    const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("localityLanguage", "en");
    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      countryCode?: string;
      city?: string;
      locality?: string;
    };
    if (!data.countryCode) return null;
    return {
      country: data.countryCode,
      city: data.city || data.locality || null,
    };
  } catch {
    return null;
  }
}

function setLocCookie(res: NextResponse, loc: ReturnType<typeof buildLocationFromCountry>) {
  res.cookies.set(LOC_COOKIE, encodeLocation(loc), {
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    sameSite: "lax",
  });
}

/** Auto-detect from edge headers, client IP, or optional GPS coords */
export async function GET(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`loc:detect:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));
  const persist = searchParams.get("persist") !== "0";

  if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    const geo = await reverseGeocode(lat, lon);
    if (geo?.country) {
      const loc = buildLocationFromCountry({
        country: geo.country,
        city: geo.city,
        mode: "auto",
        source: "gps",
      });
      const res = NextResponse.json({
        ok: true,
        ...loc,
        detected: true,
        method: "gps",
      });
      if (persist) setLocCookie(res, loc);
      return res;
    }
  }

  const edge = locationFromEdgeHeaders(req.headers);
  if (edge.country) {
    const loc = buildLocationFromCountry({
      country: edge.country,
      city: edge.city,
      mode: "auto",
      source: "edge",
    });
    const res = NextResponse.json({ ok: true, ...loc, detected: true, method: "edge" });
    if (persist) setLocCookie(res, loc);
    return res;
  }

  const fromIp = (await lookupIp(ip)) || (await lookupSelf());
  if (fromIp?.country) {
    const loc = buildLocationFromCountry({
      country: fromIp.country,
      city: fromIp.city,
      mode: "auto",
      source: "ip",
    });
    const res = NextResponse.json({ ok: true, ...loc, detected: true, method: "ip" });
    if (persist) setLocCookie(res, loc);
    return res;
  }

  return NextResponse.json({
    ok: true,
    detected: false,
    country: null,
    region: null,
    city: null,
    label: "International",
    method: "none",
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    country?: string | null;
    region?: string | null;
    city?: string | null;
    international?: boolean;
    mode?: "auto" | "manual";
    source?: "cookie" | "edge" | "ip" | "gps" | "default";
    lat?: number;
    lon?: number;
  };

  const mode = body.mode === "auto" ? "auto" : "manual";

  if (body.lat != null && body.lon != null) {
    const geo = await reverseGeocode(Number(body.lat), Number(body.lon));
    if (geo?.country) {
      const loc = buildLocationFromCountry({
        country: geo.country,
        city: geo.city || body.city,
        mode,
        source: "gps",
      });
      const res = NextResponse.json({ ok: true, ...loc });
      setLocCookie(res, loc);
      return res;
    }
  }

  if (body.international) {
    const value = encodeLocation({
      country: null,
      region: null,
      city: null,
      label: "International",
      mode,
      source: "default",
    });
    const res = NextResponse.json({ ok: true, label: "International", mode });
    res.cookies.set(LOC_COOKIE, value, {
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
      sameSite: "lax",
    });
    return res;
  }

  const country = body.country ? String(body.country).toUpperCase().slice(0, 2) : null;
  const region = body.region || (country ? regionForCountry(country)?.slug || null : null);
  const city = body.city ? String(body.city).trim() : null;
  const label = city
    ? `${city}, ${country ? countryLabel(country) : "Local"}`
    : country
      ? countryLabel(country)
      : "International";

  const value = encodeLocation({
    country,
    region,
    city,
    label,
    mode,
    source: body.source || "cookie",
  });
  const res = NextResponse.json({ ok: true, label, country, region, city, mode });
  res.cookies.set(LOC_COOKIE, value, {
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    sameSite: "lax",
  });
  return res;
}
