/**
 * Image URL helpers — proxy arbitrary remote CDNs through wsrv.nl so
 * next/image only ever sees allowlisted hostnames.
 */
/** Route remote images through our own proxy (origin first, wsrv.nl fallback). */
function proxyRemote(src: string, width: number, quality: number) {
  const params = new URLSearchParams({
    url: src,
    w: String(Math.round(width)),
    q: String(Math.round(quality)),
  });
  return `/api/img?${params.toString()}`;
}

function unwrapWsrv(url: URL): string | null {
  const inner = url.searchParams.get("url");
  return inner ? decodeImageSrc(inner) : null;
}

export function decodeImageSrc(src: string) {
  return src
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .trim();
}

/** Tiny trackers, Google News wrappers, and icons that always render broken. */
export function isWeakImageUrl(raw: string) {
  const src = decodeImageSrc(raw);
  if (!src) return true;
  return /news\.google\.com\/|encrypted-tbn|\/favicon|1x1|pixel\.gif|spacer\.|gstatic\.com\/favicon|doubleclick|googlesyndication/i.test(
    src,
  );
}

/** Prefer a larger original from known news CDNs instead of upscaling a 140px thumb. */
export function upgradeSyndicatedImageUrl(raw: string): string {
  const src = decodeImageSrc(raw);
  if (!src || src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
    return src;
  }

  try {
    const url = new URL(src);

    if (url.hostname.includes("ichef.bbci.co.uk")) {
      url.pathname = url.pathname.replace(/\/news\/\d+\//, "/news/1024/");
      url.pathname = url.pathname.replace(/\/ace\/standard\/\d+\//, "/ace/standard/1024/");
      return url.toString();
    }

    if (url.hostname.includes("guim.co.uk")) {
      url.pathname = url.pathname.replace(/\/(\d{2,3})\.(jpe?g|png|webp)$/i, "/1000.$2");
      const width = Number(url.searchParams.get("width") || 0);
      if (width && width < 1000) url.searchParams.set("width", "1000");
      const w = Number(url.searchParams.get("w") || 0);
      if (w && w < 1000) url.searchParams.set("w", "1000");
      return url.toString();
    }

    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      if (!url.searchParams.get("w") || Number(url.searchParams.get("w")) < 1600) {
        url.searchParams.set("w", "1920");
      }
      url.searchParams.set("q", "90");
      return url.toString();
    }

    url.pathname = url.pathname.replace(/-\d{2,4}x\d{2,4}(\.(jpe?g|png|webp|gif))$/i, "$1");

    for (const key of ["w", "width", "resize"]) {
      const n = Number(String(url.searchParams.get(key) || "").split(",")[0]);
      if (n && n < 1200) {
        if (key === "resize") url.searchParams.delete(key);
        else url.searchParams.set(key, "1600");
      }
    }

    return url.toString();
  } catch {
    return src;
  }
}

export function resolvePublicImageSrc(
  raw: string,
  width = 1920,
  quality = 90,
): { src: string; proxied: boolean } {
  const src = upgradeSyndicatedImageUrl(raw);
  if (!src || src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
    return { src, proxied: false };
  }

  try {
    const url = new URL(src);
    const q = Math.min(90, Math.max(60, quality));
    const w = Math.max(96, width);

    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("w", String(w));
      url.searchParams.set("q", String(q));
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      url.searchParams.set("fm", "jpg");
      return { src: url.toString(), proxied: false };
    }

    if (url.hostname === "wsrv.nl" || url.hostname === "images.weserv.nl") {
      const inner = unwrapWsrv(url);
      if (inner) return { src: proxyRemote(inner, w, q), proxied: true };
    }

    return { src: proxyRemote(url.toString(), w, q), proxied: true };
  } catch {
    return { src, proxied: false };
  }
}

/** next/image custom loader (local paths + already-resolved remotes) */
export default function mediaLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  return resolvePublicImageSrc(src, width, quality ?? 90).src;
}
