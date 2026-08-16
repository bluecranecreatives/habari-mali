"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { transitionArticle } from "@/lib/editorial/workflow";
import { getAIService } from "@/lib/ai";
import { readingTimeMinutes, slugify } from "@/lib/utils";
import { EditorialStatus } from "@/lib/constants";
import { runIngestionPipeline } from "@/lib/news/ingestion";
import { revalidatePublicSite } from "@/lib/cache/public";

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

  const ai = await getAIService();
  const seo = await ai.generateSEO({ title, body });
  const classified = await ai.classifyArticle({ title, description: subtitle });

  const audienceScope = String(formData.get("audienceScope") || "GLOBAL");
  const countries = String(formData.get("targetCountries") || "")
    .split(/[,\s]+/)
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const regions = String(formData.get("targetRegions") || "")
    .split(/[,\s]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  const cities = String(formData.get("targetCities") || "")
    .split(/,/)
    .map((c) => c.trim())
    .filter(Boolean);
  const localeLabel = String(formData.get("localeLabel") || "").trim() || null;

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
      audienceScope,
      targetCountriesJson: JSON.stringify(countries),
      targetRegionsJson: JSON.stringify(regions),
      targetCitiesJson: JSON.stringify(cities),
      localeLabel,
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

export async function updateArticleTargeting(articleId: string, formData: FormData) {
  await requirePermission("articles.write");
  const audienceScope = String(formData.get("audienceScope") || "GLOBAL");
  const countries = String(formData.get("targetCountries") || "")
    .split(/[,\s]+/)
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const regions = String(formData.get("targetRegions") || "")
    .split(/[,\s]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  const cities = String(formData.get("targetCities") || "")
    .split(/,/)
    .map((c) => c.trim())
    .filter(Boolean);
  const localeLabel = String(formData.get("localeLabel") || "").trim() || null;

  await prisma.article.update({
    where: { id: articleId },
    data: {
      audienceScope,
      targetCountriesJson: JSON.stringify(countries),
      targetRegionsJson: JSON.stringify(regions),
      targetCitiesJson: JSON.stringify(cities),
      localeLabel,
    },
  });
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath("/blog");
}

export async function updateSocialStatus(postId: string, status: string) {
  const session = await requirePermission("social.manage");
  await prisma.socialPost.update({
    where: { id: postId },
    data: {
      status,
      ...(status === "APPROVED" ? { approverId: session.user.id } : {}),
    },
  });
  revalidatePath("/admin/social");
}

/** Approve and send immediately via the configured connector (Ayrshare or local). */
export async function publishSocialNow(postId: string) {
  const session = await requirePermission("social.manage");
  await prisma.socialPost.update({
    where: { id: postId },
    data: { status: "APPROVED", approverId: session.user.id },
  });
  const { publishSocialPost } = await import("@/lib/social/jobs");
  await publishSocialPost(postId);
  revalidatePath("/admin/social");
}

export async function runSocialPublishQueue() {
  await requirePermission("social.manage");
  const { runSocialScheduler } = await import("@/lib/social/jobs");
  await runSocialScheduler();
  revalidatePath("/admin/social");
}

export async function regenerateSocialForArticle(articleId: string) {
  await requirePermission("social.manage");
  const { queueSocialDrafts } = await import("@/lib/editorial/workflow");
  await queueSocialDrafts(articleId);
  revalidatePath("/admin/social");
  revalidatePath(`/admin/articles/${articleId}`);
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

export async function saveAdSenseConfig(formData: FormData) {
  await requirePermission("ads.manage");
  const client = String(formData.get("clientId") || "").trim();
  await prisma.setting.upsert({
    where: { key: "ads.adsense.client" },
    update: { value: client },
    create: { key: "ads.adsense.client", value: client },
  });
  const placements = ["HEADER", "LEADERBOARD", "IN_ARTICLE", "SIDEBAR", "MOBILE"] as const;
  for (const p of placements) {
    const slot = String(formData.get(`slot_${p}`) || "").trim();
    const key = `ads.adsense.slot.${p}`;
    await prisma.setting.upsert({
      where: { key },
      update: { value: slot },
      create: { key, value: slot },
    });
  }
  revalidatePath("/admin/ads");
  revalidatePath("/");
  redirect("/admin/ads?adsense=1");
}

export async function createAdvertisement(formData: FormData) {
  await requirePermission("ads.manage");
  const name = String(formData.get("name") || "").trim();
  const placement = String(formData.get("placement") || "LEADERBOARD");
  const imageUrl = String(formData.get("imageUrl") || "") || null;
  const targetUrl = String(formData.get("targetUrl") || "") || null;
  const htmlSnippet = String(formData.get("htmlSnippet") || "") || null;
  const notes = String(formData.get("notes") || "") || null;
  const startRaw = String(formData.get("startAt") || "");
  const endRaw = String(formData.get("endAt") || "");
  const isActive = formData.get("isActive") === "on";
  const cpmRate = Number(formData.get("cpmRate") || 5);
  const cpcRate = Number(formData.get("cpcRate") || 0.4);
  const budgetRaw = String(formData.get("budgetCap") || "");

  if (!name) throw new Error("Ad name required");

  await prisma.advertisement.create({
    data: {
      name,
      placement,
      imageUrl,
      targetUrl,
      htmlSnippet,
      notes,
      isActive,
      cpmRate: Number.isFinite(cpmRate) ? cpmRate : 5,
      cpcRate: Number.isFinite(cpcRate) ? cpcRate : 0.4,
      budgetCap: budgetRaw ? Number(budgetRaw) : null,
      startAt: startRaw ? new Date(startRaw) : null,
      endAt: endRaw ? new Date(endRaw) : null,
    },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/advertise");
  revalidatePath("/");
  redirect("/admin/ads?created=1");
}

export async function toggleAdvertisement(adId: string, isActive: boolean) {
  await requirePermission("ads.manage");
  await prisma.advertisement.update({
    where: { id: adId },
    data: { isActive },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/");
  redirect(`/admin/ads?toggled=1`);
}

export async function updateAdvertisement(adId: string, formData: FormData) {
  await requirePermission("ads.manage");
  const name = String(formData.get("name") || "").trim();
  const placement = String(formData.get("placement") || "LEADERBOARD");
  const startRaw = String(formData.get("startAt") || "");
  const endRaw = String(formData.get("endAt") || "");
  const cpmRate = Number(formData.get("cpmRate") || 5);
  const cpcRate = Number(formData.get("cpcRate") || 0.4);
  const budgetRaw = String(formData.get("budgetCap") || "");
  await prisma.advertisement.update({
    where: { id: adId },
    data: {
      ...(name ? { name } : {}),
      placement,
      startAt: startRaw ? new Date(startRaw) : null,
      endAt: endRaw ? new Date(endRaw) : null,
      isActive: formData.get("isActive") === "on",
      targetUrl: String(formData.get("targetUrl") || "") || null,
      imageUrl: String(formData.get("imageUrl") || "") || null,
      htmlSnippet: String(formData.get("htmlSnippet") || "") || null,
      notes: String(formData.get("notes") || "") || null,
      cpmRate: Number.isFinite(cpmRate) ? cpmRate : 5,
      cpcRate: Number.isFinite(cpcRate) ? cpcRate : 0.4,
      budgetCap: budgetRaw ? Number(budgetRaw) : null,
    },
  });
  revalidatePath("/admin/ads");
  revalidatePath("/");
  redirect("/admin/ads?updated=1");
}

/** @deprecated use updateAdvertisement */
export async function updateAdvertisementSchedule(adId: string, formData: FormData) {
  return updateAdvertisement(adId, formData);
}

export async function deleteAdvertisement(adId: string) {
  await requirePermission("ads.manage");
  await prisma.advertisement.delete({ where: { id: adId } });
  revalidatePath("/admin/ads");
  revalidatePath("/");
  redirect("/admin/ads?deleted=1");
}

export async function saveAdOpportunity(formData: FormData) {
  await requirePermission("ads.manage");
  const id = String(formData.get("id") || "");
  const data = {
    title: String(formData.get("title") || "").trim(),
    placement: String(formData.get("placement") || "LEADERBOARD"),
    description: String(formData.get("description") || "") || null,
    cpmFrom: Number(formData.get("cpmFrom") || 5),
    cpcFrom: Number(formData.get("cpcFrom") || 0.35),
    monthlyFrom: String(formData.get("monthlyFrom") || "")
      ? Number(formData.get("monthlyFrom"))
      : null,
    isAvailable: formData.get("isAvailable") === "on",
    sortOrder: Number(formData.get("sortOrder") || 0),
  };
  if (!data.title) throw new Error("Title required");
  if (id) {
    await prisma.adOpportunity.update({ where: { id }, data });
  } else {
    await prisma.adOpportunity.create({ data });
  }
  revalidatePath("/admin/ads");
  revalidatePath("/advertise");
  redirect("/admin/ads?opportunity=1");
}

export async function deleteAdOpportunity(id: string) {
  await requirePermission("ads.manage");
  await prisma.adOpportunity.delete({ where: { id } });
  revalidatePath("/admin/ads");
  revalidatePath("/advertise");
  redirect("/admin/ads?opportunity=deleted");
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

export async function saveNewsApiControls(formData: FormData) {
  await requirePermission("sources.manage");
  const { getNewsApiConfig, saveNewsApiConfig } = await import("@/lib/news/config");
  const current = await getNewsApiConfig();

  const guardianIncoming = String(formData.get("guardianApiKey") || "");
  const newsIncoming = String(formData.get("newsApiKey") || "");
  const keepGuardian = guardianIncoming.includes("••••") || guardianIncoming.trim() === "";
  const keepNews = newsIncoming.includes("••••") || newsIncoming.trim() === "";

  const feeds = String(formData.get("rssFeeds") || "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("http"));

  await saveNewsApiConfig({
    enabled: formData.get("enabled") === "on",
    provider: String(formData.get("provider") || "rss") as
      | "rss"
      | "guardian"
      | "newsapi"
      | "stub",
    query: String(formData.get("query") || current.query),
    maxArticles: Number(formData.get("maxArticles") || current.maxArticles),
    minCredibility: Number(formData.get("minCredibility") || current.minCredibility),
    autoDraft: formData.get("autoDraft") === "on",
    guardianApiKey: keepGuardian ? current.guardianApiKey : guardianIncoming.trim(),
    newsApiKey: keepNews ? current.newsApiKey : newsIncoming.trim(),
    rssFeeds: feeds.length ? feeds : current.rssFeeds,
  });

  // Keep ingest job enable in sync with news.enabled
  await prisma.scheduledJob.updateMany({
    where: { name: "ingest" },
    data: { isEnabled: formData.get("enabled") === "on" },
  });

  revalidatePath("/admin/sources");
  revalidatePath("/admin/settings");
  redirect("/admin/sources?saved=1");
}

export async function runIngestNow(_formData?: FormData) {
  void _formData;
  await requirePermission("sources.manage");
  let result: Awaited<ReturnType<typeof runIngestionPipeline>>;
  try {
    result = await runIngestionPipeline();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Ingest failed";
    redirect(`/admin/sources?ingest=error&message=${encodeURIComponent(msg.slice(0, 180))}`);
  }
  revalidatePath("/admin/sources");
  revalidatePath("/admin/queue");
  revalidatePath("/admin/articles");
  revalidatePath("/admin");
  revalidatePublicSite();
  const params = new URLSearchParams({
    ingest: "1",
    imported: String(result.imported),
    drafts: String(result.drafts),
    fetched: String(result.totalFetched),
    provider:
      "provider" in result && result.provider ? String(result.provider) : "unknown",
  });
  if ("skipped" in result && result.skipped) {
    params.set("skipped", "1");
    params.set("reason", "reason" in result ? String(result.reason) : "unknown");
  }
  redirect(`/admin/sources?${params.toString()}`);
}

export async function runAiAssist(articleId: string, action: string) {
  await requirePermission("ai.run");
  const article = await prisma.article.findUniqueOrThrow({ where: { id: articleId } });
  const ai = await getAIService();
  let output: unknown;
  if (action === "enrich") {
    const { regenerateRicherBrief } = await import("@/lib/editorial/workflow");
    await regenerateRicherBrief(articleId);
    output = { enriched: true };
  } else if (action === "seo") {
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

  const { getAIProviderLabel } = await import("@/lib/ai");
  await prisma.aiGeneration.create({
    data: {
      articleId,
      action,
      provider: await getAIProviderLabel(),
      output: JSON.stringify(output),
      success: true,
    },
  });
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/admin/queue");
  revalidatePath(`/article/${article.slug}`);
}

export async function createIntegrationFromTemplate(formData: FormData) {
  await requirePermission("settings.manage");
  const templateSlug = String(formData.get("templateSlug") || "custom");
  const makePrimary = formData.get("isPrimary") === "on";
  const { upsertIntegration } = await import("@/lib/integrations/store");
  const { getTemplate } = await import("@/lib/integrations/catalog");
  const template = getTemplate(templateSlug);
  const config: Record<string, string> = {};
  const secretUpdates: Record<string, string> = {};
  for (const field of template?.fields || []) {
    const raw = String(formData.get(field.key) || "");
    if (field.secret) secretUpdates[field.key] = raw;
    else if (field.config) config[field.key] = raw;
  }
  await upsertIntegration({
    templateSlug,
    name: String(formData.get("name") || template?.name || "Integration"),
    isPrimary: makePrimary,
    isEnabled: formData.get("isEnabled") !== "off",
    notes: String(formData.get("notes") || "") || null,
    config,
    secretUpdates,
  });
  revalidatePath("/admin/integrations");
  redirect("/admin/integrations");
}

export async function updateIntegration(id: string, formData: FormData) {
  await requirePermission("settings.manage");
  const { upsertIntegration } = await import("@/lib/integrations/store");
  const { prisma: db } = await import("@/lib/db");
  const row = await db.integration.findUnique({ where: { id } });
  if (!row) throw new Error("Integration not found");
  const { getTemplate } = await import("@/lib/integrations/catalog");
  const template = getTemplate(row.driver) || getTemplate(row.slug);

  const config: Record<string, string> = {};
  const secretUpdates: Record<string, string> = {};
  for (const field of template?.fields || [
    { key: "apiKey", secret: true as const },
    { key: "baseUrl", config: true as const },
    { key: "extra", config: true as const },
    { key: "model", config: true as const },
    { key: "from", config: true as const },
    { key: "feeds", config: true as const },
    { key: "clientId", config: true as const },
    { key: "measurementId", config: true as const },
    { key: "profileKey", secret: true as const },
  ]) {
    const raw = String(formData.get(field.key) || "");
    if (field.secret) secretUpdates[field.key] = raw;
    else config[field.key] = raw;
  }

  await upsertIntegration({
    id,
    name: String(formData.get("name") || row.name),
    isEnabled: formData.get("isEnabled") === "on",
    isPrimary: formData.get("isPrimary") === "on",
    notes: String(formData.get("notes") || "") || null,
    config,
    secretUpdates,
  });
  revalidatePath("/admin/integrations");
  redirect("/admin/integrations");
}

export async function deleteIntegrationAction(id: string) {
  await requirePermission("settings.manage");
  const { deleteIntegration } = await import("@/lib/integrations/store");
  await deleteIntegration(id);
  revalidatePath("/admin/integrations");
}

export async function toggleIntegrationAction(id: string, enabled: boolean) {
  await requirePermission("settings.manage");
  const { setIntegrationEnabled } = await import("@/lib/integrations/store");
  await setIntegrationEnabled(id, enabled);
  revalidatePath("/admin/integrations");
}

export async function setPrimaryIntegrationAction(id: string) {
  await requirePermission("settings.manage");
  const { setIntegrationPrimary } = await import("@/lib/integrations/store");
  await setIntegrationPrimary(id);
  revalidatePath("/admin/integrations");
}

export async function seedIntegrationsFromEnv() {
  await requirePermission("settings.manage");
  const { ensureDefaultIntegrations } = await import("@/lib/integrations/store");
  await ensureDefaultIntegrations();
  revalidatePath("/admin/integrations");
}

export async function uploadMediaAsset(formData: FormData) {
  const session = await requirePermission("media.manage");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose an image or file to upload");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Max upload size is 8MB");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const { getStorageProvider } = await import("@/lib/storage");
  const uploaded = await getStorageProvider().upload({
    filename: file.name || "upload.bin",
    mimeType: file.type || "application/octet-stream",
    bytes,
  });
  await prisma.mediaAsset.create({
    data: {
      filename: file.name || "upload.bin",
      url: uploaded.url,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: bytes.length,
      altText: String(formData.get("altText") || "") || null,
      uploadedById: session.user.id,
    },
  });
  revalidatePath("/admin/media");
}

export async function sendNewsletterDraftAction(draftId: string) {
  await requirePermission("newsletter.manage");
  const { sendNewsletterDraft } = await import("@/lib/social/jobs");
  await sendNewsletterDraft(draftId);
  revalidatePath("/admin/newsletters");
}

export async function generateStudioCampaign(formData: FormData) {
  const session = await requirePermission(["social.manage", "ai.run"]);
  const brief = String(formData.get("brief") || "").trim();
  if (!brief) throw new Error("Tell the AI what content to create");
  const { createCampaignFromBrief } = await import("@/lib/social/campaigns");
  const campaign = await createCampaignFromBrief({
    brief,
    linkUrl: String(formData.get("linkUrl") || "").trim() || undefined,
    aiSlug: String(formData.get("aiSlug") || "auto"),
    imageMode: (String(formData.get("imageMode") || "opensource") as
      | "ai"
      | "opensource"
      | "none"),
    createdById: session.user.id,
  });
  revalidatePath("/admin/studio");
  redirect(`/admin/studio/${campaign.id}`);
}

export async function saveStudioCampaign(campaignId: string, formData: FormData) {
  await requirePermission("social.manage");
  const { updateCampaignVariants } = await import("@/lib/social/campaigns");
  const platforms = ["LINKEDIN", "FACEBOOK", "INSTAGRAM", "X", "WHATSAPP", "TELEGRAM"];
  const variants = platforms
    .map((platform) => ({
      platform,
      content: String(formData.get(`content_${platform}`) || "").trim(),
    }))
    .filter((v) => v.content);
  await updateCampaignVariants(campaignId, variants, {
    title: String(formData.get("title") || "").trim() || undefined,
    linkUrl: String(formData.get("linkUrl") || "").trim() || null,
    imageUrl: String(formData.get("imageUrl") || "").trim() || null,
  });
  revalidatePath(`/admin/studio/${campaignId}`);
  redirect(`/admin/studio/${campaignId}?saved=1`);
}

export async function confirmPostCampaign(campaignId: string, formData: FormData) {
  const session = await requirePermission("social.manage");
  const confirmed = formData.get("confirm") === "yes";
  if (!confirmed) {
    redirect(`/admin/studio/${campaignId}?error=confirm`);
  }
  const { postCampaignToSocials } = await import("@/lib/social/campaigns");
  const result = await postCampaignToSocials(campaignId, session.user.id);
  revalidatePath(`/admin/studio/${campaignId}`);
  revalidatePath("/admin/social");
  const q = result.allOk ? "posted=1" : "posted=partial";
  redirect(`/admin/studio/${campaignId}?${q}`);
}

export async function createAiFictionAction(formData: FormData) {
  const session = await requirePermission(["ai.run", "articles.write"]);
  const brief = String(formData.get("brief") || "").trim();
  if (!brief) throw new Error("Add a creative brief for the AI");

  const publishMode = String(formData.get("publishMode") || "review") === "automatic"
    ? "automatic"
    : "review";
  const socialRaw = String(formData.get("socialMode") || "off");
  const socialMode =
    socialRaw === "automatic" || socialRaw === "review" ? socialRaw : "off";

  const { createAiFictionEpisode } = await import("@/lib/fiction/ai-create");
  const result = await createAiFictionEpisode({
    brief,
    seriesId: String(formData.get("seriesId") || "").trim() || null,
    newSeriesTitle: String(formData.get("newSeriesTitle") || "").trim() || null,
    aiSlug: String(formData.get("aiSlug") || "auto"),
    imageMode: (String(formData.get("imageMode") || "opensource") as
      | "ai"
      | "opensource"
      | "none"),
    publishMode,
    socialMode,
    tone: String(formData.get("tone") || "").trim() || undefined,
    createdById: session.user.id,
  });

  revalidatePath("/blog");
  revalidatePath("/");
  revalidatePath("/admin/fiction");
  revalidatePath("/admin/articles");
  revalidatePath("/admin/queue");

  // Prefer social review UI when a campaign was queued for approval
  if (result.campaignId && !result.socialPosted) {
    redirect(`/admin/studio/${result.campaignId}?fiction=1`);
  }
  if (!result.published) {
    redirect(`/admin/articles/${result.article.id}?fiction=review`);
  }
  redirect(`/article/${result.article.slug}?fiction=auto`);
}
