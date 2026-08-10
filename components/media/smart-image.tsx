import Image, { type ImageProps } from "next/image";
import { resolvePublicImageSrc } from "@/lib/media/image-loader";
import { cn } from "@/lib/utils";

type SmartImageProps = Omit<ImageProps, "src" | "alt"> & {
  src: string;
  alt?: string;
  /** Hero / LCP image — loads eagerly with high priority */
  priority?: boolean;
  /** Layout hint for srcset */
  tone?: "hero" | "card" | "article" | "thumb";
};

const SIZES: Record<NonNullable<SmartImageProps["tone"]>, string> = {
  hero: "(max-width: 768px) 100vw, 560px",
  card: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  article: "(max-width: 768px) 100vw, 900px",
  thumb: "96px",
};

const WIDTH_HINT: Record<NonNullable<SmartImageProps["tone"]>, number> = {
  hero: 900,
  card: 640,
  article: 1200,
  thumb: 128,
};

/**
 * Always feed next/image an allowlisted host.
 * Arbitrary syndicated CDNs are rewritten to wsrv.nl first (avoids remotePatterns errors).
 */
export function SmartImage({
  src,
  alt = "",
  priority = false,
  tone = "card",
  className,
  quality = 70,
  ...rest
}: SmartImageProps) {
  if (!src) return null;

  const { src: safeSrc } = resolvePublicImageSrc(src, WIDTH_HINT[tone], Number(quality) || 70);

  // Fallback <img> if somehow still off-allowlist (shouldn't happen)
  const needsFallback =
    /^https?:\/\//i.test(safeSrc) &&
    !/^(https:\/\/(wsrv\.nl|images\.weserv\.nl|images\.unsplash\.com)\b)/i.test(safeSrc) &&
    !safeSrc.startsWith("/");

  if (needsFallback) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- off-allowlist CDN fallback
      <img
        src={safeSrc}
        alt={alt}
        className={cn("bg-paper-deep", className)}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }

  return (
    <Image
      src={safeSrc}
      alt={alt}
      quality={quality}
      sizes={rest.sizes || SIZES[tone]}
      priority={priority}
      {...(!priority ? { loading: "lazy" as const } : {})}
      decoding="async"
      className={cn("bg-paper-deep", className)}
      {...rest}
    />
  );
}
