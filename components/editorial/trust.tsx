import Link from "next/link";
import { PublishedTime } from "@/components/editorial/published-time";

export function TrustMeta({
  publishedAt,
  updatedAt,
  authorName,
  authorHref,
  reviewerName,
  sourceName,
  sourceUrl,
}: {
  publishedAt?: Date | null;
  updatedAt?: Date | null;
  authorName?: string;
  authorHref?: string;
  reviewerName?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  /** @deprecated unused on public pages */
  aiAssisted?: boolean;
  isSyndicated?: boolean;
}) {
  return (
    <dl className="grid gap-2 text-xs text-muted border-y border-line py-4 my-6">
      {authorName && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">By</dt>
          <dd>
            {authorHref ? (
              <Link href={authorHref} className="text-ink underline-offset-2 hover:underline">
                {authorName}
              </Link>
            ) : (
              authorName
            )}
          </dd>
        </div>
      )}
      {publishedAt && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Published</dt>
          <dd>
            <PublishedTime date={publishedAt} />
          </dd>
        </div>
      )}
      {updatedAt && publishedAt && updatedAt.getTime() - publishedAt.getTime() > 6 * 60 * 60 * 1000 && (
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
      {(sourceName || sourceUrl) && (
        <div className="flex gap-2">
          <dt className="uppercase tracking-wider">Source</dt>
          <dd>
            {sourceUrl ? (
              <a href={sourceUrl} rel="noopener noreferrer" className="underline underline-offset-2">
                {sourceName || "Link"}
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
