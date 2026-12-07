import type { Metadata } from "next";
import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { prisma } from "@/lib/db";
import { AdSlot } from "@/components/ads/ad-slot";
import { TrustMeta } from "@/components/editorial/trust";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { ContinueOnSite } from "@/components/editorial/continue-reading";
import { BookmarkButton } from "@/components/engagement/bookmark-button";
import { ReadingProgress } from "@/components/engagement/reading-progress";
import { FictionBanner, NextEpisodeCard } from "@/components/engagement/series-nav";
import { LeadForm } from "@/components/marketing/lead-form";
import { SmartImage } from "@/components/media/smart-image";
import { getReaderMembership } from "@/lib/billing/membership";
import { articleSchema, breadcrumbSchema, JsonLd } from "@/lib/seo/schema";
import { presentArticleHtml, presentDek } from "@/lib/editorial/present";
import { absoluteUrl } from "@/lib/utils";
import Link from "next/link";

type Props = { params: Promise<{ slug: string }> };

const BUSINESS_LEAD_CATEGORIES = new Set([
  "business",
  "finance",
  "economy",
  "markets",
  "policy",
  "investment",
]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({
    where: { slug },
    include: { author: true },
  });
  if (!article || article.editorialStatus !== "PUBLISHED") return { title: "Article" };
  const image = article.ogImageUrl || article.featuredImageUrl;
  const absoluteImage = image ? (image.startsWith("http") ? image : absoluteUrl(image)) : undefined;
  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.subtitle || undefined,
    alternates: { canonical: article.canonicalUrl || absoluteUrl(`/article/${article.slug}`) },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    authors: [{ name: article.author.name, url: absoluteUrl(`/author/${article.author.slug}`) }],
    openGraph: {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.subtitle || undefined,
      type: "article",
      url: absoluteUrl(`/article/${article.slug}`),
      siteName: "Habari Mali",
      locale: "en_US",
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      images: absoluteImage ? [absoluteImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.subtitle || undefined,
      images: absoluteImage ? [absoluteImage] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({
    where: { slug },
    include: {
      author: true,
      category: true,
      medicalReviewer: true,
      citations: { orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: true } },
      series: true,
      relatedFrom: { include: { to: { include: { category: true, author: true } } } },
    },
  });
  if (!article || article.editorialStatus !== "PUBLISHED") notFound();

  let nextEpisode: { slug: string; title: string; episodeNumber: number | null } | null = null;
  if (article.seriesId && article.episodeNumber != null) {
    nextEpisode = await prisma.article.findFirst({
      where: {
        seriesId: article.seriesId,
        editorialStatus: "PUBLISHED",
        episodeNumber: { gt: article.episodeNumber },
      },
      orderBy: { episodeNumber: "asc" },
      select: { slug: true, title: true, episodeNumber: true },
    });
  }

  const relatedLinked =
    article.relatedFrom.length > 0
      ? article.relatedFrom.map((r) => r.to)
      : [];

  const relatedFallback = await prisma.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      NOT: { id: article.id },
      OR: [
        { isSyndicated: false },
        { category: { slug: { in: ["blog", "explainers", "opinion", article.category.slug] } } },
        { contentType: { in: ["EDUCATIONAL", "EXPLAINER", "OPINION"] } },
        { categoryId: article.categoryId },
      ],
    },
    include: { category: true, author: true },
    orderBy: [{ isSyndicated: "asc" }, { publishedAt: "desc" }],
    take: 6,
  });

  const relatedMap = new Map<string, (typeof relatedFallback)[number]>();
  for (const a of [...relatedLinked, ...relatedFallback]) {
    relatedMap.set(a.id, a as (typeof relatedFallback)[number]);
  }
  const related = Array.from(relatedMap.values())
    .sort((a, b) => (b.publishedAt?.getTime() || 0) - (a.publishedAt?.getTime() || 0))
    .slice(0, 6);
  const continueReading = related.slice(0, 4);
  const relatedCards = related.slice(0, 3);

  const rawBody = presentArticleHtml(article.body);
  const safeBody = sanitizeHtml(rawBody, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h2", "h3"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt"],
    },
  });

  const shareUrl = absoluteUrl(`/article/${article.slug}`);
  const member = await getReaderMembership();
  const earlyLocked =
    Boolean(article.memberEarlyUntil) &&
    article.memberEarlyUntil!.getTime() > Date.now() &&
    !member.isPlus;

  const teaserBody = earlyLocked
    ? sanitizeHtml(
        `<p>${article.excerpt || article.subtitle || ""}</p><p><em>This episode is in early access for Habari Mali Plus members. It unlocks for everyone soon.</em></p>`,
        { allowedTags: ["p", "em", "strong"] },
      )
    : safeBody;

  return (
    <div className="container-site py-8">
      <ReadingProgress
        slug={article.slug}
        title={article.title}
        seriesTitle={article.series?.title}
        isFiction={article.isFiction}
      />
      <AnalyticsBeacon path={`/article/${article.slug}`} articleId={article.id} />
      <JsonLd
        data={[
          articleSchema(article),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: article.category.name, path: `/category/${article.category.slug}` },
            { name: article.title, path: `/article/${article.slug}` },
          ]),
        ]}
      />

      <AdSlot placement="LEADERBOARD" className="mb-8" />

      <article className="max-w-3xl">
        <div className="eyebrow flex flex-wrap gap-3">
          <a href={`/category/${article.category.slug}`}>{article.category.name}</a>
          {article.isFiction && <span className="text-accent">Fiction</span>}
          {article.series && (
            <a href="/blog?shelf=fiction">
              {article.series.title}
              {article.episodeNumber ? ` · Ep ${article.episodeNumber}` : ""}
            </a>
          )}
          {article.isSponsored && <span className="text-accent">Sponsored</span>}
        </div>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl md:text-5xl leading-tight">
          {article.title}
        </h1>
        {article.subtitle && presentDek(article.subtitle) && (
          <p className="mt-4 text-xl text-muted leading-relaxed">{presentDek(article.subtitle)}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <TrustMeta
            publishedAt={article.publishedAt}
            updatedAt={article.updatedAt}
            authorName={article.author.name}
            authorHref={`/author/${article.author.slug}`}
            reviewerName={article.medicalReviewer?.name}
            sourceName={article.sourceName}
            sourceUrl={article.originalSourceUrl}
          />
          <BookmarkButton slug={article.slug} title={article.title} />
        </div>

        {article.featuredImageUrl && (
          <div className="relative w-full aspect-[16/9] mb-8 mt-6 overflow-hidden bg-paper-deep" data-parallax>
            <SmartImage
              src={article.featuredImageUrl}
              alt={article.featuredImageAlt || ""}
              fill
              tone="article"
              priority
              className="object-cover"
            />
          </div>
        )}

        {article.isFiction ? <FictionBanner /> : null}

        {earlyLocked && (
          <div className="mb-6 border border-accent/40 bg-accent/10 p-5">
            <div className="eyebrow text-accent">Plus early access</div>
            <p className="mt-2 text-sm leading-relaxed">
              Members can read this episode now. Everyone else gets it{" "}
              {article.memberEarlyUntil
                ? `after ${article.memberEarlyUntil.toLocaleString()}`
                : "soon"}
              . News stays free — this is only for fiction drops.
            </p>
            <Link
              href="/plus"
              className="inline-block mt-4 bg-accent text-paper px-4 py-2 text-xs uppercase tracking-wider"
            >
              Unlock with Plus · $4.99/mo
            </Link>
          </div>
        )}

        <div className="prose-article" dangerouslySetInnerHTML={{ __html: teaserBody }} />

        {article.isFiction && !earlyLocked && (
          <NextEpisodeCard
            seriesTitle={article.series?.title || "Series"}
            episodeNumber={article.episodeNumber || 1}
            cliffhanger={article.cliffhanger}
            next={nextEpisode}
          />
        )}

        {!article.isFiction && BUSINESS_LEAD_CATEGORIES.has(article.category.slug) && (
          <section className="my-10 border border-line bg-paper p-6">
            <LeadForm
              kind="BUSINESS"
              compact
              sourcePath={`/article/${article.slug}`}
              sourceTitle={article.title}
              heading="Need help with your business?"
              intro="Advertising, services or a question for the money desk — tell us what you need."
            />
          </section>
        )}

        <AdSlot placement="IN_ARTICLE" className="my-8" />

        <ContinueOnSite articles={continueReading} />

        {article.citations.filter((c) => c.url !== article.originalSourceUrl).length > 0 && (
          <section className="mt-10">
            <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">References</h2>
            <ul className="space-y-2 text-sm">
              {article.citations
                .filter((c) => c.url !== article.originalSourceUrl)
                .map((c) => (
                <li key={c.id}>
                  {c.url ? (
                    <a href={c.url} rel="noopener noreferrer" className="text-teal-deep underline">
                      {c.label}
                    </a>
                  ) : (
                    c.label
                  )}
                  {c.note && c.note.toLowerCase() !== "source" ? (
                    <span className="text-muted"> — {c.note}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        )}

        {article.correctionsNote && (
          <section className="mt-8 border border-line p-4 text-sm">
            <div className="eyebrow mb-2">Correction</div>
            <p>{article.correctionsNote}</p>
          </section>
        )}

        <div className="mt-8 flex flex-wrap gap-3 text-xs uppercase tracking-wider">
          <span className="text-muted">Share</span>
          <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}`} rel="noopener noreferrer">X</a>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} rel="noopener noreferrer">LinkedIn</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} rel="noopener noreferrer">Facebook</a>
        </div>

        {article.tags.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {article.tags.map(({ tag }) => (
              <a
                key={tag.id}
                href={`/topic/${tag.slug}`}
                className="text-xs border border-line px-2 py-1 hover:border-teal"
              >
                {tag.name}
              </a>
            ))}
          </div>
        )}
      </article>

      {relatedCards.length > 0 && (
        <section className="mt-14">
          <h2 className="font-[family-name:var(--font-display)] text-3xl border-b border-line pb-2 mb-6">
            Related
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {relatedCards.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
