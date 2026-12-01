import Link from "next/link";
import { SmartImage } from "@/components/media/smart-image";

/** High-dopamine fiction cover: big image, curiosity badge, progress, open-loop CTA */
export function FictionSeriesCard({
  title,
  description,
  coverImageUrl,
  episodeCount,
  href,
  tagline,
}: {
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  episodeCount: number;
  href: string;
  tagline?: string;
}) {
  const hook = tagline || "Fiction";

  return (
    <Link
      href={href}
      className="group relative block overflow-hidden border border-line bg-black text-white shadow-[0_12px_40px_rgba(11,31,36,0.18)] hover:border-accent transition-colors"
    >
      <div className="relative aspect-[4/5] sm:aspect-[16/11] overflow-hidden">
        {coverImageUrl ? (
          <SmartImage
            src={coverImageUrl}
            alt=""
            fill
            tone="card"
            className="object-cover scale-105 group-hover:scale-110 transition-transform duration-700 ease-out"
          />
        ) : (
          <div className="absolute inset-0 bg-neutral-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <span className="bg-accent text-paper text-[0.65rem] uppercase tracking-[0.14em] px-2 py-1">
            Fiction
          </span>
          <span className="bg-black/45 backdrop-blur-sm text-white text-[0.65rem] uppercase tracking-[0.14em] px-2 py-1">
            {episodeCount} episodes
          </span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-5">
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-accent font-semibold">
            {hook}
          </p>
          <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl md:text-3xl leading-tight group-hover:text-white">
            {title}
          </h3>
          <p className="mt-2 text-sm text-white/75 line-clamp-2 leading-relaxed">
            {description}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-white">
            <span className="bg-accent text-paper px-3 py-1.5 group-hover:bg-teal transition-colors">
              Start episode 1 →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function FictionEpisodeCard({
  title,
  subtitle,
  image,
  href,
  episodeLabel,
}: {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  href: string;
  episodeLabel?: string | null;
}) {
  return (
    <Link href={href} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden bg-paper-deep mb-3">
        {image ? (
          <SmartImage
            src={image}
            alt=""
            fill
            tone="card"
            className="object-cover group-hover:scale-[1.04] transition-transform duration-500"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-90" />
        <span className="absolute top-2 left-2 bg-accent text-paper text-[0.65rem] uppercase tracking-wider px-2 py-1">
          {episodeLabel || "Fiction"}
        </span>
        <span className="absolute bottom-2 right-2 text-[0.65rem] uppercase tracking-wider text-white/90 opacity-0 group-hover:opacity-100 transition-opacity">
          Read →
        </span>
      </div>
      <h3 className="font-[family-name:var(--font-display)] text-xl leading-snug group-hover:text-teal-deep transition-colors">
        {title}
      </h3>
      {subtitle ? (
        <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-2">{subtitle}</p>
      ) : null}
    </Link>
  );
}
