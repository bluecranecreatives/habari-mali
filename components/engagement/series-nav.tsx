import Link from "next/link";

export function FictionBanner() {
  return (
    <div className="mb-6 border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-relaxed">
      <strong className="text-accent uppercase tracking-wider text-xs">Fiction</strong>
      <span className="ml-2">
      This is a work of fiction.
      </span>
    </div>
  );
}

export function NextEpisodeCard({
  seriesTitle,
  episodeNumber,
  cliffhanger,
  next,
}: {
  seriesTitle: string;
  episodeNumber: number;
  cliffhanger?: string | null;
  next: { slug: string; title: string; episodeNumber: number | null } | null;
}) {
  if (!next) {
    return (
      <div className="my-10 border border-line bg-ink text-paper p-6">
        <div className="eyebrow text-paper/60">End of available episodes</div>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">{seriesTitle}</h3>
        <p className="mt-3 text-sm text-paper/75">
          More episodes will appear on the Blog. Subscribe to the newsletter for new drops.
        </p>
        <Link
          href="/blog?shelf=fiction"
          className="inline-block mt-4 bg-accent text-paper px-4 py-2 text-xs uppercase tracking-wider"
        >
          More fiction
        </Link>
      </div>
    );
  }

  return (
    <div className="my-10 border border-teal bg-teal/5 p-6 animate-rise">
      <div className="eyebrow">{seriesTitle}</div>
      <h3 className="mt-2 font-[family-name:var(--font-display)] text-3xl">
        Next: Episode {next.episodeNumber ?? episodeNumber + 1}
      </h3>
      <p className="mt-2 text-lg font-medium">{next.title}</p>
      {cliffhanger ? (
        <p className="mt-3 text-muted italic leading-relaxed">&ldquo;{cliffhanger}&rdquo;</p>
      ) : null}
      <Link
        href={`/article/${next.slug}`}
        className="inline-flex mt-5 bg-accent text-paper px-5 py-2.5 text-xs uppercase tracking-wider hover:bg-teal-deep transition-colors"
      >
        Read the next episode →
      </Link>
    </div>
  );
}
