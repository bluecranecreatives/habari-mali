import Link from "next/link";
import { formatDate } from "@/lib/utils";

type ArticleCardProps = {
  article: {
    title: string;
    slug: string;
    subtitle?: string | null;
    publishedAt?: Date | null;
    readingTimeMinutes?: number;
    featuredImageUrl?: string | null;
    isSponsored?: boolean;
    audienceScope?: string | null;
    localeLabel?: string | null;
    category?: { name: string; slug: string } | null;
    author?: { name: string } | null;
  };
  variant?: "hero" | "standard" | "compact";
};

function GeoBadge({
  audienceScope,
  localeLabel,
}: {
  audienceScope?: string | null;
  localeLabel?: string | null;
}) {
  if (!audienceScope && !localeLabel) return null;
  const text =
    localeLabel ||
    (audienceScope === "INTERNATIONAL"
      ? "International"
      : audienceScope === "GLOBAL"
        ? "Global"
        : audienceScope || "");
  if (!text) return null;
  return (
    <span className="text-[0.65rem] uppercase tracking-wider text-teal-deep">{text}</span>
  );
}

export function ArticleCard({ article, variant = "standard" }: ArticleCardProps) {
  if (variant === "hero") {
    return (
      <article className="animate-rise grid md:grid-cols-2 gap-6 items-end">
        <div>
          <div className="eyebrow flex flex-wrap gap-2 items-center">
            <span>{article.category?.name ?? "News"}</span>
            <GeoBadge audienceScope={article.audienceScope} localeLabel={article.localeLabel} />
          </div>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl md:text-5xl leading-[1.05] tracking-tight">
            <Link href={`/article/${article.slug}`} className="hover:text-teal-deep transition-colors">
              {article.title}
            </Link>
          </h1>
          {article.subtitle && (
            <p className="mt-4 text-lg text-muted leading-relaxed max-w-xl">{article.subtitle}</p>
          )}
          <div className="mt-5 text-sm text-muted flex flex-wrap gap-3">
            {article.author?.name && <span>{article.author.name}</span>}
            <span>{formatDate(article.publishedAt)}</span>
            {article.readingTimeMinutes ? <span>{article.readingTimeMinutes} min read</span> : null}
            {article.isSponsored ? <span className="text-accent uppercase tracking-wider text-xs">Sponsored</span> : null}
          </div>
        </div>
        {article.featuredImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.featuredImageUrl}
            alt=""
            className="w-full aspect-[16/10] object-cover animate-rise-delay"
          />
        ) : (
          <div className="w-full aspect-[16/10] bg-paper-deep" />
        )}
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article className="py-3 border-b border-line last:border-0">
        <div className="eyebrow flex flex-wrap gap-2">
          <span>{article.category?.name}</span>
          <GeoBadge audienceScope={article.audienceScope} localeLabel={article.localeLabel} />
        </div>
        <h3 className="mt-1 font-[family-name:var(--font-display)] text-lg leading-snug">
          <Link href={`/article/${article.slug}`} className="hover:text-teal-deep">
            {article.title}
          </Link>
        </h3>
        <div className="mt-1 text-xs text-muted">{formatDate(article.publishedAt)}</div>
      </article>
    );
  }

  return (
    <article className="group">
      {article.featuredImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.featuredImageUrl}
          alt=""
          className="w-full aspect-[16/10] object-cover mb-3"
          loading="lazy"
        />
      ) : (
        <div className="w-full aspect-[16/10] bg-paper-deep mb-3" />
      )}
      <div className="eyebrow flex gap-2 items-center flex-wrap">
        <span>{article.category?.name}</span>
        <GeoBadge audienceScope={article.audienceScope} localeLabel={article.localeLabel} />
        {article.isSponsored ? <span className="text-accent">Sponsored</span> : null}
      </div>
      <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl leading-snug group-hover:text-teal-deep transition-colors">
        <Link href={`/article/${article.slug}`}>{article.title}</Link>
      </h3>
      {article.subtitle && <p className="mt-2 text-sm text-muted leading-relaxed">{article.subtitle}</p>}
      <div className="mt-3 text-xs text-muted flex gap-3">
        <span>{formatDate(article.publishedAt)}</span>
        {article.readingTimeMinutes ? <span>{article.readingTimeMinutes} min</span> : null}
      </div>
    </article>
  );
}
