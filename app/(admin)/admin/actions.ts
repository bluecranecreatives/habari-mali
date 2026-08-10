"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { transitionArticle } from "@/lib/editorial/workflow";
import { getAIService } from "@/lib/ai";
import { readingTimeMinutes, slugify } from "@/lib/utils";
import { EditorialStatus } from "@/lib/constants";

export async function publishArticle(articleId: string) {
  const session = await requirePermission(["articles.publish", "editorial.review"]);
  await transitionArticle(
    articleId,
    EditorialStatus.PUBLISHED,
    session.user.id,
    "Published from CMS",
  );
  revalidatePath("/admin/articles");
  revalidatePath("/admin/queue");
  revalidatePath("/");
}

export async function approveArticle(articleId: string) {
  const session = await requirePermission("editorial.review");
  await transitionArticle(articleId, EditorialStatus.APPROVED, session.user.id, "Approved");
  revalidatePath("/admin/queue");
}

export async function sendToEditorReview(articleId: string) {
  const session = await requirePermission("editorial.review");
  await transitionArticle(
    articleId,
    EditorialStatus.EDITOR_REVIEW,
    session.user.id,
    "Moved to editor review",
  );
  revalidatePath("/admin/queue");
}

export async function rejectArticle(articleId: string, comments?: string) {
  const session = await requirePermission("editorial.review");
  await transitionArticle(articleId, EditorialStatus.REJECTED, session.user.id, comments);
  revalidatePath("/admin/queue");
}

export async function createArticle(formData: FormData) {
  await requirePermission("articles.write");
  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const categoryId = String(formData.get("categoryId") || "");
  const subtitle = String(formData.get("subtitle") || "");
  if (!title || !body || !categoryId) throw new Error("Missing fields");

  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst());
  if (!author) throw new Error("No author");

  let slug = slugify(title);
  if (await prisma.article.findUnique({ where: { slug } })) {
    slug = `${slug}-${Date.now().toString(36)}`;
  }

  const ai = getAIService();
  const seo = await ai.generateSEO({ title, body });
  const classified = await ai.classifyArticle({ title, description: subtitle });

  await prisma.article.create({
    data: {
      title,
      slug,
      subtitle,
      body,
      excerpt: subtitle || seo.seoDescription,
      authorId: author.id,
      categoryId,
      editorialStatus: EditorialStatus.DRAFT,
      contentType: "NEWS",
      readingTimeMinutes: readingTimeMinutes(body),
      medicalDisclaimerRequired: true,
      claimRisk: classified.claimRisk,
      seoTitle: seo.seoTitle,
      seoDescription: seo.seoDescription,
      searchText: `${title} ${subtitle} ${body}`.toLowerCase(),
      aiAssisted: false,
    },
  });

  revalidatePath("/admin/articles");
}

export async function updateSocialStatus(postId: string, status: string) {
  await requirePermission("social.manage");
  await prisma.socialPost.update({
    where: { id: postId },
    data: { status },
  });
  revalidatePath("/admin/social");
}

export async function saveSetting(key: string, formData: FormData) {
  await requirePermission("settings.manage");
  const value = String(formData.get("value") || "");
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/admin/ads");
  revalidatePath("/");
}

export async function createAdvertisement(formData: FormData) {
  await requirePermission("ads.manage");
  const name = String(formData.get("name") || "").trim();
  const placement = String(formData.get("placement") || "LEADERBOARD");
  const imageUrl = String(formData.get("imageUrl") || "") || null;
  const targetUrl = String(formData.get("targetUrl") || "") || null;
  const htmlSnippet = String(formData.get("htmlSnippet") || "") || null;
  const startRaw = String(formData.get("startAt") || "");
  const endRaw = String(formData.get("endAt") || "");
  const isActive = formData.get("isActive") === "on";

  if (!name) throw new Error("Ad name required");

  await prisma.advertisement.create({
    data: {
      name,
      placement,
      imageUrl,
      targetUrl,
      htmlSnippet,
      isActive,
      startAt: startRaw ? new Date(startRaw) : null,
      endAt: endRaw ? new Date(endRaw) : null,
    },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/");
}

export async function toggleAdvertisement(adId: string, isActive: boolean) {
  await requirePermission("ads.manage");
  await prisma.advertisement.update({
    where: { id: adId },
    data: { isActive },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/");
}

export async function updateAdvertisementSchedule(adId: string, formData: FormData) {
  await requirePermission("ads.manage");
  const name = String(formData.get("name") || "").trim();
  const startRaw = String(formData.get("startAt") || "");
  const endRaw = String(formData.get("endAt") || "");
  await prisma.advertisement.update({
    where: { id: adId },
    data: {
      ...(name ? { name } : {}),
      startAt: startRaw ? new Date(startRaw) : null,
      endAt: endRaw ? new Date(endRaw) : null,
      isActive: formData.get("isActive") === "on",
      targetUrl: String(formData.get("targetUrl") || "") || null,
      imageUrl: String(formData.get("imageUrl") || "") || null,
    },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/");
}

export async function deleteAdvertisement(adId: string) {
  await requirePermission("ads.manage");
  await prisma.advertisement.delete({ where: { id: adId } });
  revalidatePath("/admin/ads");
  revalidatePath("/");
}

export async function updateJobSchedule(jobName: string, formData: FormData) {
  await requirePermission("settings.manage");
  const cronExpr = String(formData.get("cronExpr") || "").trim();
  const isEnabled = formData.get("isEnabled") === "on";
  await prisma.scheduledJob.update({
    where: { name: jobName },
    data: { cronExpr: cronExpr || null, isEnabled },
  });
  revalidatePath("/admin/settings");
}

export async function runAiAssist(articleId: string, action: string) {
  await requirePermission("ai.run");
  const article = await prisma.article.findUniqueOrThrow({ where: { id: articleId } });
  const ai = getAIService();
  let output: unknown;
  if (action === "seo") {
    output = await ai.generateSEO({ title: article.title, body: article.body });
    const seo = output as { seoTitle: string; seoDescription: string };
    await prisma.article.update({
      where: { id: articleId },
      data: { seoTitle: seo.seoTitle, seoDescription: seo.seoDescription },
    });
  } else if (action === "tags") {
    output = await ai.generateTags({ title: article.title, body: article.body });
  } else if (action === "factcheck") {
    output = await ai.factCheckClaims(article.body);
    const fact = output as { overallStatus: string };
    await prisma.article.update({
      where: { id: articleId },
      data: { factCheckStatus: fact.overallStatus, editorialStatus: EditorialStatus.FACT_CHECK },
    });
  } else {
    output = await ai.summarizeArticle(article.body);
  }

  await prisma.aiGeneration.create({
    data: {
      articleId,
      action,
      provider: process.env.AI_PROVIDER || "stub",
      output: JSON.stringify(output),
      success: true,
    },
  });
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/admin/queue");
}
