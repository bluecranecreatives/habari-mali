import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { getAIService } from "@/lib/ai";
import { ClaimRisk, EditorialStatus } from "@/lib/constants";
import { readingTimeMinutes, slugify } from "@/lib/utils";
import { siteUrl } from "@/lib/utils";

export function hashUrl(url: string) {
  return createHash("sha256").update(url.trim().toLowerCase()).digest("hex");
}

export function fingerprintTitle(title: string) {
  return createHash("sha256")
    .update(title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim())
    .digest("hex")
    .slice(0, 32);
}

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

/** Healthcare safety + editorial rules before publish / auto-publish */
export async function applyEditorialGates(articleId: string) {
  const article = await prisma.article.findUniqueOrThrow({
    where: { id: articleId },
    include: { category: true },
  });

  const highRisk =
    article.claimRisk === ClaimRisk.HIGH ||
    article.claimRisk === ClaimRisk.CRITICAL;

  if (highRisk || article.category.requireHumanApproval || !article.category.allowAutoPublish) {
    const next =
      highRisk || article.category.isHealthcare
        ? EditorialStatus.EDITOR_REVIEW
        : EditorialStatus.EDITOR_REVIEW;
    await prisma.article.update({
      where: { id: articleId },
      data: {
        editorialStatus: next,
        factCheckStatus:
          highRisk ? "PENDING" : article.factCheckStatus,
      },
    });
    await prisma.editorialReview.create({
      data: {
        articleId,
        stage: next,
        decision: "queued",
        comments: highRisk
          ? "High-risk medical claim detected — human approval required"
          : "Category requires human approval before publish",
      },
    });
    return { autoPublished: false, status: next };
  }

  await prisma.article.update({
    where: { id: articleId },
    data: {
      editorialStatus: EditorialStatus.PUBLISHED,
      publishedAt: new Date(),
    },
  });
  return { autoPublished: true, status: EditorialStatus.PUBLISHED };
}

export async function transitionArticle(
  articleId: string,
  to: string,
  reviewerId?: string,
  comments?: string,
) {
  const article = await prisma.article.update({
    where: { id: articleId },
    data: {
      editorialStatus: to,
      publishedAt: to === EditorialStatus.PUBLISHED ? new Date() : undefined,
      lastReviewedAt: to === EditorialStatus.APPROVED || to === EditorialStatus.PUBLISHED
        ? new Date()
        : undefined,
    },
  });
  await prisma.editorialReview.create({
    data: {
      articleId,
      reviewerId,
      stage: to,
      decision: to,
      comments,
    },
  });
  if (to === EditorialStatus.PUBLISHED) {
    await queueSocialDrafts(articleId);
  }
  return article;
}

export async function queueSocialDrafts(articleId: string) {
  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article || article.editorialStatus !== EditorialStatus.PUBLISHED) return;
  const ai = getAIService();
  const url = siteUrl(`/article/${article.slug}`);
  const platforms = ["LINKEDIN", "FACEBOOK", "INSTAGRAM", "X", "WHATSAPP", "TELEGRAM"] as const;
  for (const platform of platforms) {
    const content = await ai.generateSocialPost({
      title: article.title,
      excerpt: article.excerpt || article.subtitle || "",
      url,
      platform,
    });
    await prisma.socialPost.create({
      data: {
        articleId,
        platform,
        content,
        status: "PENDING_APPROVAL",
      },
    });
  }
}

export async function createDraftFromSource(opts: {
  sourceArticleId: string;
  authorId: string;
}) {
  const sourceArticle = await prisma.sourceArticle.findUniqueOrThrow({
    where: { id: opts.sourceArticleId },
    include: { source: true },
  });
  const ai = getAIService();
  const classified = await ai.classifyArticle({
    title: sourceArticle.title,
    description: sourceArticle.description || undefined,
  });
  const generated = await ai.generateArticle({
    headline: sourceArticle.title,
    sourceSummary: sourceArticle.description || sourceArticle.title,
    sourceUrl: sourceArticle.url,
  });
  const seo = await ai.generateSEO({ title: generated.title, body: generated.body });
  const fact = await ai.factCheckClaims(generated.body);
  const category =
    (await prisma.category.findUnique({ where: { slug: classified.categorySlug } })) ||
    (await prisma.category.findUnique({ where: { slug: "healthcare" } }));

  if (!category) throw new Error("No category available");

  let slug = seo.slug || slugify(generated.title);
  const existing = await prisma.article.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const plain = generated.body.replace(/<[^>]+>/g, " ");
  const article = await prisma.article.create({
    data: {
      title: generated.title,
      slug,
      subtitle: generated.subtitle,
      body: generated.body,
      excerpt: generated.excerpt,
      authorId: opts.authorId,
      categoryId: category.id,
      editorialStatus: EditorialStatus.AI_REVIEW,
      contentType: classified.contentType,
      readingTimeMinutes: readingTimeMinutes(plain),
      sourceName: sourceArticle.source.name,
      originalSourceUrl: sourceArticle.url,
      isSyndicated: true,
      aiAssisted: true,
      medicalDisclaimerRequired: category.isHealthcare,
      claimRisk: classified.claimRisk,
      factCheckStatus: fact.overallStatus,
      seoTitle: seo.seoTitle,
      seoDescription: seo.seoDescription,
      featuredImageUrl: sourceArticle.imageUrl,
      searchText: `${generated.title} ${generated.subtitle} ${plain}`.toLowerCase(),
      sourceArticleId: sourceArticle.id,
      storyClusterId: sourceArticle.storyClusterId,
      citations: {
        create: [
          {
            label: sourceArticle.source.name,
            url: sourceArticle.url,
            note: "Syndicated metadata / original brief; not a full republication",
          },
        ],
      },
    },
  });

  await prisma.aiGeneration.create({
    data: {
      articleId: article.id,
      action: "generateArticle",
      provider: process.env.AI_PROVIDER || "stub",
      model: process.env.AI_MODEL || "stub",
      output: JSON.stringify({ classified, seo, fact }),
      success: true,
    },
  });

  for (const tagName of classified.tags.slice(0, 6)) {
    const tagSlug = slugify(tagName);
    if (!tagSlug) continue;
    const tag = await prisma.tag.upsert({
      where: { slug: tagSlug },
      update: {},
      create: { name: tagName, slug: tagSlug },
    });
    await prisma.articleTag.upsert({
      where: { articleId_tagId: { articleId: article.id, tagId: tag.id } },
      update: {},
      create: { articleId: article.id, tagId: tag.id },
    });
  }

  return applyEditorialGates(article.id);
}
