import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

/** Same-origin image proxy: fetch from origin first, fall back to wsrv.nl. */
const MAX_BYTES = 25 * 1024 * 1024;
const TIMEOUT_MS = 20_000;
/** 8x8 neutral gray PNG — shown only when every upstream source fails. */
const PLACEHOLDER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4APMOGVHbHSAEEsAROxCnMTAAAAAElFTkSuQmCC",
  "base64",
);
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function fail(status: number, message: string) {
  return new NextResponse(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}

function isBlockedHost(hostname: string) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || h === "localhost" || /\.(localhost|local|internal|lan)$/.test(h)) return true;
  if (/^[0-9.]+$/.test(h)) {
    const a = h.split(".").map(Number);
    if (a.length !== 4) return true;
    return (
      a[0] === 0 ||
      a[0] === 10 ||
      a[0] === 127 ||
      (a[0] === 169 && a[1] === 254) ||
      (a[0] === 172 && a[1]! >= 16 && a[1]! <= 31) ||
      (a[0] === 192 && a[1] === 168)
    );
  }
  return h.includes(":");
}

async function grab(target: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(target, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "user-agent": UA, accept: "image/avif,image/webp,image/*,*/*;q=0.8", referer: `${new URL(target).origin}/` },
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw) return fail(400, "missing url");

  let url: URL;
  try {
    url = new URL(raw.replace(/&amp;/gi, "&").trim());
  } catch {
    return fail(400, "bad url");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return fail(400, "bad protocol");
  if (isBlockedHost(url.hostname)) return fail(400, "blocked host");
  url.protocol = "https:";

  const candidates = [url.toString()];
  if (!/(^|\.)wsrv\.nl$|(^|\.)weserv\.nl$/i.test(url.hostname)) {
    candidates.push(`https://wsrv.nl/?url=${encodeURIComponent(url.toString())}&output=webp&n=-1`);
  }

  for (const candidate of candidates) {
    try {
      const res = await grab(candidate);
      const type = res.headers.get("content-type") || "";
      const size = Number(res.headers.get("content-length") || 0);
      if (!res.ok || !res.body || !type.startsWith("image/") || size > MAX_BYTES) {
        await res.body?.cancel().catch(() => {});
        continue;
      }
      return new NextResponse(res.body, {
        status: 200,
        headers: {
          "content-type": type,
          "cache-control": "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400",
          "x-image-source": new URL(candidate).hostname,
        },
      });
    } catch {
      // try the next source
    }
  }

  return new NextResponse(PLACEHOLDER, {
    status: 200,
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=3600",
      "x-image-fallback": "1",
    },
  });
}
