import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { AdSlot } from "@/components/ads/ad-slot";
import { NewsletterForm } from "@/components/marketing/newsletter-form";
import { LocationPicker } from "@/components/geo/location-picker";
import { getReaderLocation } from "@/lib/geo/location";
import { findPublishedArticles } from "@/lib/geo/query";
import { readingTimeMinutes, slugify } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "MedInsight Blog — deeper explainers, analysis, and newsroom insights on healthcare and related affairs.",
};

async function ensureBlogCategory() {
  return prisma.category.upsert({
    where: { slug: "blog" },
    update: {
      name: "Blog",
      description:
        "Longer-form analysis and explainers from the MedInsight newsroom — same editorial standards as our news coverage.",
      requireHumanApproval: true,
      allowAutoPublish: false,
      isHealthcare: false,
      sortOrder: 12,
    },
    create: {
      name: "Blog",
      slug: "blog",
      description:
        "Longer-form analysis and explainers from the MedInsight newsroom — same editorial standards as our news coverage.",
      requireHumanApproval: true,
      allowAutoPublish: false,
      isHealthcare: false,
      sortOrder: 12,
    },
  });
}

async function ensureStarterPosts(blogCategoryId: string) {
  const count = await prisma.article.count({
    where: { categoryId: blogCategoryId, editorialStatus: "PUBLISHED" },
  });
  if (count > 0) return;

  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst());
  if (!author) return;

  const posts = [
    {
      title: "How MedInsight approaches AI-assisted healthcare reporting",
      subtitle: "Why editors stay accountable when machines help with drafts and SEO.",
      body: `<p>Artificial intelligence can speed research and drafting, but healthcare reporting still requires human judgment, sourcing, and clear boundaries between news and medical advice.</p>
<p>This post explains how our editorial workflow uses AI for assistance—not autopilot publishing—especially when claims involve treatment, diagnosis, or medication.</p>
<p>Read our <a href="/ai-usage-policy">AI Usage Policy</a> and <a href="/editorial-policy">Editorial Policy</a> for the full standards.</p>`,
    },
    {
      title: "Reading a clinical study without overclaiming the results",
      subtitle: "A practical guide for non-specialist readers following medical research news.",
      body: `<p>Study headlines often outrun the evidence. Sample size, endpoints, conflicts of interest, and absolute versus relative risk all change what a finding actually means.</p>
<p>This explainer walks through a simple checklist we use when summarizing peer-reviewed work for an international audience—without turning journalism into clinical advice.</p>`,
    },
  ];

  for (const post of posts) {
    const slug = slugify(post.title);
    await prisma.article.upsert({
      where: { slug },
      update: {},
      create: {
        title: post.title,
        slug,
        subtitle: post.subtitle,
        body: post.body,
        excerpt: post.subtitle,
        authorId: author.id,
        categoryId: blogCategoryId,
        editorialStatus: "PUBLISHED",
        contentType: "EDUCATIONAL",
        publishedAt: new Date(),
        readingTimeMinutes: readingTimeMinutes(post.body),
        medicalDisclaimerRequired: true,
        seoTitle: post.title,
        seoDescription: post.subtitle,
        searchText: `${post.title} ${post.subtitle} ${post.body}`.toLowerCase(),
        aiAssisted: false,
      },
    });
  }
}

export default async function BlogPage() {
  const blog = await ensureBlogCategory();
  await ensureStarterPosts(blog.id);
  const loc = await getReaderLocation();

  const posts = await findPublishedArticles({
    take: 24,
    preferLocal: true,
    location: loc,
    where: {
      OR: [
        { categoryId: blog.id },
        { category: { slug: "explainers" } },
        { contentType: { in: ["EDUCATIONAL", "EXPLAINER"] } },
      ],
    },
  });

  const featured = posts[0];
  const rest = posts.slice(1);

  return (
    <div>
      <AnalyticsBeacon path="/blog" />
      <div className="border-b border-line bg-ink text-paper">
        <div className="container-site py-10 md:py-14">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="eyebrow text-paper/55">From the newsroom</div>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-5xl md:text-6xl tracking-tight">
                Blog
              </h1>
              <p className="mt-4 max-w-2xl text-paper/75 leading-relaxed">
                Deeper explainers and analysis—international and local editions under the same
                editorial standards.
              </p>
            </div>
            <div className="bg-paper text-ink">
              <LocationPicker currentLabel={loc.label} />
            </div>
          </div>
        </div>
      </div>

      <div className="container-site py-10 space-y-12">
        <AdSlot placement="LEADERBOARD" />

        {featured ? (
          <ArticleCard article={featured} variant="hero" />
        ) : (
          <p className="text-muted">No blog posts published yet.</p>
        )}

        <div className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
              <h2 className="font-[family-name:var(--font-display)] text-3xl">Latest posts</h2>
              <Link href="/category/blog" className="text-xs uppercase tracking-wider text-teal-deep">
                Blog category
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-8">
              {rest.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </div>
          <aside className="space-y-6">
            <AdSlot placement="SIDEBAR" />
            <div className="bg-ink text-paper p-5">
              <div className="eyebrow text-paper/60">Newsletter</div>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">
                Get briefings + blog explainers
              </h3>
              <p className="mt-2 text-sm text-paper/70 mb-4">
                Weekly analysis alongside the daily healthcare digest.
              </p>
              <NewsletterForm topics={["blog", "healthcare"]} />
            </div>
            <div className="border border-line p-4 text-sm text-muted leading-relaxed">
              Editors: publish to the <strong className="text-ink">Blog</strong> category (or
              Explainers / Educational) in the CMS. Posts appear here automatically after publish.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
