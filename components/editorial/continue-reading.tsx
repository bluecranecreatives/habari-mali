import Link from "next/link";

export function SyndicatedBriefBanner({
  sourceName,
  sourceUrl,
}: {
  sourceName?: string | null;
  sourceUrl?: string | null;
}) {
  if (!sourceUrl) return null;
  let host = sourceName || "original publisher";
  try {
    host = new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    // keep fallback
  }

  return (
    <aside className="my-6 border border-line bg-paper-deep/70 p-4">
      <div className="eyebrow mb-2">MedInsight briefing</div>
      <p className="text-sm text-ink-soft leading-relaxed">
        This is an <strong>original MedInsight briefing</strong> based on publicly reported
        developments. We summarize context and implications here — we do not republish the full
        copyrighted article.
      </p>
      <a
        href={sourceUrl}
        rel="noopener noreferrer"
        className="mt-3 inline-flex bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider hover:bg-teal-deep"
      >
        Read full original on {host}
      </a>
    </aside>
  );
}

export function ContinueOnMedInsight({
  articles,
}: {
  articles: {
    id: string;
    title: string;
    slug: string;
    subtitle?: string | null;
    category?: { name: string } | null;
  }[];
}) {
  if (!articles.length) {
    return (
      <aside className="mt-10 border border-line p-5">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Continue on MedInsight</h2>
        <p className="mt-2 text-sm text-muted">
          Explore our{" "}
          <Link href="/blog" className="text-teal-deep underline">
            Blog
          </Link>{" "}
          and{" "}
          <Link href="/news" className="text-teal-deep underline">
            latest news
          </Link>{" "}
          for original analysis and explainers.
        </p>
      </aside>
    );
  }

  return (
    <aside className="mt-10 border border-line p-5 bg-paper-deep/40">
      <div className="eyebrow">Stay on MedInsight</div>
      <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl">Continue reading</h2>
      <p className="mt-2 text-sm text-muted mb-4">
        Related explainers and coverage from our newsroom — no need to leave the site.
      </p>
      <ul className="space-y-3">
        {articles.map((a) => (
          <li key={a.id} className="border-b border-line pb-3 last:border-0">
            <div className="text-[0.65rem] uppercase tracking-wider text-muted">
              {a.category?.name || "MedInsight"}
            </div>
            <Link
              href={`/article/${a.slug}`}
              className="font-[family-name:var(--font-display)] text-lg hover:text-teal-deep"
            >
              {a.title}
            </Link>
            {a.subtitle && <p className="text-sm text-muted mt-1">{a.subtitle}</p>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-wider">
        <Link href="/blog" className="text-teal-deep">
          Blog
        </Link>
        <Link href="/news" className="text-teal-deep">
          Latest news
        </Link>
        <Link href="/newsletter" className="text-teal-deep">
          Newsletter
        </Link>
      </div>
    </aside>
  );
}
