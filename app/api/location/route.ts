import { NextResponse } from "next/server";
import {
  LOC_COOKIE,
  encodeLocation,
} from "@/lib/geo/location";
import { countryLabel, regionForCountry } from "@/lib/geo/regions";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    country?: string | null;
    region?: string | null;
    city?: string | null;
    international?: boolean;
  };

  if (body.international) {
    const value = encodeLocation({
      country: null,
      region: null,
      city: null,
      label: "International",
    });
    const res = NextResponse.json({ ok: true, label: "International" });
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

  const value = encodeLocation({ country, region, city, label });
  const res = NextResponse.json({ ok: true, label, country, region, city });
  res.cookies.set(LOC_COOKIE, value, {
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    sameSite: "lax",
  });
  return res;
}
