/**
 * Image URL helpers — proxy arbitrary remote CDNs through wsrv.nl so
 * next/image only ever sees allowlisted hostnames.
 */
export function decodeImageSrc(src: string) {
  return src
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .trim();
}

export function resolvePublicImageSrc(
  raw: string,
  width = 1200,
  quality = 72,
): { src: string; proxied: boolean } {
  const src = decodeImageSrc(raw);
  if (!src || src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
    return { src, proxied: false };
  }

  try {
    const url = new URL(src);

    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality));
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      return { src: url.toString(), proxied: false };
    }

    if (url.hostname === "wsrv.nl" || url.hostname === "images.weserv.nl") {
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality));
      return { src: url.toString(), proxied: true };
    }

    const params = new URLSearchParams({
      url: src,
      w: String(width),
      q: String(quality),
      output: "webp",
      we: "",
      n: "-1",
    });
    return { src: `https://wsrv.nl/?${params.toString()}`, proxied: true };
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
  return resolvePublicImageSrc(src, width, quality ?? 72).src;
}
