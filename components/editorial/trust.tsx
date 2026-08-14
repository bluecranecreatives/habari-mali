import Link from "next/link";

export function MedicalDisclaimer({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-muted border-l-2 border-teal pl-3 my-4">
        Informational only — not investment advice.{" "}
        <Link href="/investment-disclaimer" className="underline underline-offset-2">
          Read our disclaimer
        </Link>
        .
      </p>
    );
  }
  return (
    <aside className="my-8 border border-line bg-paper-deep/60 p-4 text-sm leading-relaxed text-ink-soft">
      <div className="eyebrow mb-2">Investment disclaimer</div>
      <p>
        Content on Habari Mali is for news and educational purposes. It is not a substitute for
        professional investment, legal, or tax advice, and it is not an offer to buy or sell any
        asset. Always seek qualified advice before acting.{" "}
        <Link href="/investment-disclaimer" className="text-teal-deep underline underline-offset-2">
          Full disclaimer
        </Link>
      </p>
    </aside>
  );
}

export function TrustMeta({
  publishedAt,
  updatedAt,
  authorName,
  authorHref,
  reviewerName,
  aiAssisted,
  sourceName,
  sourceUrl,
  isSyndicated,
}: {
  publishedAt?: Date | null;
  updatedAt?: Date | null;
  authorName?: string;
  authorHref?: string;
  reviewerName?: string | null;
  aiAssisted?: boolean;
  sourceName?: string | null;
  sourceUrl?: string | null;
  isSyndicated?: boolean;
}) {
  return (
    <dl className="grid gap-2 text-xs text-muted border-y border-line py-4 my-6">
      {authorName && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Published by</dt>
          <dd>
            {authorHref ? <Link href={authorHref} className="text-ink underline-offset-2 hover:underline">{authorName}</Link> : authorName}
          </dd>
        </div>
      )}
      {publishedAt && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Published</dt>
          <dd>{publishedAt.toISOString().slice(0, 10)}</dd>
        </div>
      )}
      {updatedAt && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Updated</dt>
          <dd>{updatedAt.toISOString().slice(0, 10)}</dd>
        </div>
      )}
      {reviewerName && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Reviewed by</dt>
          <dd>{reviewerName}</dd>
        </div>
      )}
      {aiAssisted && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">AI assistance</dt>
          <dd>Used for drafting/summarization; editors remain accountable. <Link href="/ai-usage-policy" className="underline">Policy</Link></dd>
        </div>
      )}
      {(sourceName || sourceUrl) && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">{isSyndicated ? "Syndicated from" : "Source"}</dt>
          <dd>
            {sourceUrl ? (
              <a href={sourceUrl} rel="noopener noreferrer" className="underline underline-offset-2">
                {sourceName || sourceUrl}
              </a>
            ) : (
              sourceName
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}
