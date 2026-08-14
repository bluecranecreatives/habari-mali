import { prisma } from "@/lib/db";
import { getAIProviderLabel, getAIService } from "@/lib/ai";
import { resolveCampaignImage, type ImageMode } from "@/lib/ai/images";
import { createCampaignFromBrief, postCampaignToSocials } from "@/lib/social/campaigns";
import { readingTimeMinutes, siteUrl, slugify } from "@/lib/utils";

export type FictionPublishMode = "review" | "automatic";
export type FictionSocialMode = "off" | "review" | "automatic";

export type CreateAiFictionInput = {
  brief: string;
  seriesId?: string | null;
  newSeriesTitle?: string | null;
  aiSlug?: string;
  imageMode?: ImageMode;
  publishMode: FictionPublishMode;
  socialMode: FictionSocialMode;
  tone?: string;
  createdById?: string;
};

function buildBody(opts: {
  dek: string;
  paragraphs: string[];
  cliffhanger: string;
  ep: number;
  total: number;
}) {
  const banner = `<aside class="fiction-banner"><strong>Fiction.</strong> Invented story for entertainment — not news, not medical advice. Ep ${opts.ep} of ${opts.total}.</aside>`;
  const hook = `<p class="fiction-hook"><strong>Cold open.</strong> ${opts.dek}</p>`;
  const paras = opts.paragraphs.map((p) => `<p>${p}</p>`).join("\n");
  const cliff = `<p class="cliffhanger"><strong>Don’t stop here.</strong> ${opts.cliffhanger}</p>`;
  return `${banner}\n${hook}\n${paras}\n${cliff}`;
}

export async function createAiFictionEpisode(input: CreateAiFictionInput) {
  const brief = input.brief.trim();
  if (!brief) throw new Error("Tell AI what fiction to create");

  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst());
  if (!author) throw new Error("No author configured");

  const blog = await prisma.category.upsert({
    where: { slug: "blog" },
    update: {},
    create: {
      name: "Blog",
      slug: "blog",
      description: "Insights and fiction",
      isHealthcare: false,
      allowAutoPublish: false,
      requireHumanApproval: true,
      sortOrder: 12,
    },
  });

  let series =
    input.seriesId
      ? await prisma.series.findUnique({ where: { id: input.seriesId } })
      : null;

  const lastEp = series
    ? await prisma.article.findFirst({
        where: { seriesId: series.id },
        orderBy: { episodeNumber: "desc" },
        select: { episodeNumber: true, cliffhanger: true },
      })
    : null;

  const episodeNumber = (lastEp?.episodeNumber || 0) + 1;
  const totalHint = Math.max(episodeNumber + 2, 5);

  const ai = await getAIService(input.aiSlug || "auto");
  const pack = await ai.generateFictionEpisode({
    brief,
    seriesTitle: series?.title || input.newSeriesTitle || undefined,
    episodeNumber,
    totalHint,
    previousCliffhanger: lastEp?.cliffhanger || undefined,
    tone: input.tone || "tense, addictive, international thriller",
  });

  if (!series) {
    const title = (input.newSeriesTitle || pack.seriesTitleSuggestion || "Habari Mali Fiction").trim();
    const slugBase = slugify(title) || `fiction-${Date.now().toString(36)}`;
    series = await prisma.series.create({
      data: {
        slug: `${slugBase}-${Date.now().toString(36).slice(-4)}`,
        title,
        description: `${pack.dek} — AI-assisted fiction under Habari Mali guidelines. Not news. Not investment advice.`,
        isFiction: true,
        status: "ONGOING",
      },
    });
  }

  const image = await resolveCampaignImage(
    pack.imagePrompt,
    input.imageMode || "opensource",
  );

  const body = buildBody({
    dek: pack.dek,
    paragraphs: pack.bodyParagraphs,
    cliffhanger: pack.cliffhanger,
    ep: episodeNumber,
    total: totalHint,
  });

  let slug = slugify(`${series.slug}-ep${episodeNumber}-${pack.headline}`).slice(0, 80);
  if (await prisma.article.findUnique({ where: { slug } })) {
    slug = `${slug}-${Date.now().toString(36)}`;
  }

  const auto = input.publishMode === "automatic";
  const earlyUntil = auto ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null;

  const article = await prisma.article.create({
    data: {
      title: pack.headline,
      slug,
      subtitle: `Ep ${episodeNumber}/${totalHint} · ${series.title} — ${pack.dek}`,
      body,
      excerpt: pack.dek,
      featuredImageUrl: image.url,
      featuredImageAlt: `${series.title} — fiction still`,
      authorId: author.id,
      categoryId: blog.id,
      editorialStatus: auto ? "PUBLISHED" : "EDITOR_REVIEW",
      contentType: "FICTION",
      isFiction: true,
      seriesId: series.id,
      episodeNumber,
      cliffhanger: pack.cliffhanger,
      memberEarlyUntil: earlyUntil,
      publishedAt: auto ? new Date() : null,
      readingTimeMinutes: readingTimeMinutes(body),
      medicalDisclaimerRequired: true,
      claimRisk: "NONE",
      factCheckStatus: "NOT_REQUIRED",
      audienceScope: "GLOBAL",
      localeLabel: `Ep ${episodeNumber}/${totalHint}`,
      aiAssisted: true,
      seoTitle: `${pack.headline} · ${series.title}`,
      seoDescription: pack.dek.slice(0, 155),
      searchText: `${pack.headline} ${pack.dek} ${series.title} fiction`.toLowerCase(),
      editorialNotes: `AI fiction (${await getAIProviderLabel()}). Mode=${input.publishMode}. Guidelines enforced.`,
    },
  });

  await prisma.aiGeneration.create({
    data: {
      articleId: article.id,
      action: "generateFictionEpisode",
      provider: await getAIProviderLabel(),
      model: process.env.AI_MODEL || "auto",
      inputHash: brief.slice(0, 120),
      output: JSON.stringify({ brief, pack }).slice(0, 8000),
      success: true,
    },
  });

  for (const tagName of pack.tags.slice(0, 6)) {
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

  const articleUrl = siteUrl(`/article/${article.slug}`);
  let campaignId: string | null = null;
  let socialPosted = false;

  if (input.socialMode !== "off" && auto) {
    // Only auto-social when article is live (has a public URL worth sharing)
    const socialBrief = `Promote Habari Mali FICTION episode (clearly label Fiction, not news): "${pack.headline}". Series: ${series.title}. Dek: ${pack.dek}. CTA: read the episode. Never give investment advice.`;
    const campaign = await createCampaignFromBrief({
      brief: socialBrief,
      linkUrl: articleUrl,
      aiSlug: input.aiSlug || "auto",
      imageMode: "none",
      createdById: input.createdById,
    });
    // Prefer fiction cover on social
    await prisma.socialCampaign.update({
      where: { id: campaign.id },
      data: { imageUrl: image.url, imageSource: image.source, imageCredit: image.credit },
    });
    campaignId = campaign.id;

    if (input.socialMode === "automatic" && input.createdById) {
      await postCampaignToSocials(campaign.id, input.createdById);
      socialPosted = true;
    }
  } else if (input.socialMode === "review") {
    const socialBrief = `Draft social for upcoming Habari Mali FICTION (label Fiction): "${pack.headline}". Series: ${series.title}. ${pack.dek}`;
    const campaign = await createCampaignFromBrief({
      brief: socialBrief,
      linkUrl: articleUrl,
      aiSlug: input.aiSlug || "auto",
      imageMode: "none",
      createdById: input.createdById,
    });
    await prisma.socialCampaign.update({
      where: { id: campaign.id },
      data: { imageUrl: image.url, status: "READY" },
    });
    campaignId = campaign.id;
  }

  return {
    article,
    series,
    campaignId,
    socialPosted,
    published: auto,
  };
}
