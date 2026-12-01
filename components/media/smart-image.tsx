"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import {
  isWeakImageUrl,
  resolvePublicImageSrc,
  upgradeSyndicatedImageUrl,
} from "@/lib/media/image-loader";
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
  hero: "(max-width: 768px) 100vw, 50vw",
  card: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  article: "(max-width: 768px) 100vw, 1100px",
  thumb: "128px",
};

const WIDTH_HINT: Record<NonNullable<SmartImageProps["tone"]>, number> = {
  hero: 1920,
  card: 1200,
  article: 1920,
  thumb: 256,
};

/**
 * Always feed next/image an allowlisted host.
 * Arbitrary syndicated CDNs are rewritten to wsrv.nl first.
 * If the proxy or optimizer fails, fall back to the original file, then hide.
 */
export function SmartImage({
  src,
  alt = "",
  priority = false,
  tone = "card",
  className,
  quality = 90,
  ...rest
}: SmartImageProps) {
  const [mode, setMode] = useState<"opt" | "raw" | "none">("opt");

  if (!src || isWeakImageUrl(src) || mode === "none") return null;

  const original = upgradeSyndicatedImageUrl(src);
  const { src: safeSrc, proxied } = resolvePublicImageSrc(original, WIDTH_HINT[tone], Number(quality) || 90);
  const fillClass = rest.fill ? "absolute inset-0 h-full w-full object-cover" : "";

  if (mode === "raw") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- last-resort original CDN
      <img
        src={original}
        alt={alt}
        className={cn("bg-paper-deep", fillClass, className)}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setMode("none")}
      />
    );
  }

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
        className={cn("bg-paper-deep", fillClass, className)}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setMode("raw")}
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
      unoptimized={proxied}
      {...(!priority ? { loading: "lazy" as const } : {})}
      decoding="async"
      className={cn("bg-paper-deep", rest.fill && "object-cover", className)}
      onError={() => setMode("raw")}
      {...rest}
    />
  );
}
