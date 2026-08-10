import { prisma } from "@/lib/db";
import { getAIService, getAIProviderLabel } from "@/lib/ai";
import { resolveCampaignImage, type ImageMode } from "@/lib/ai/images";
import type { SocialPlatform } from "@/lib/ai/types";
import { publishSocialPost } from "@/lib/social/jobs";

export type CampaignVariant = {
  platform: SocialPlatform | string;
  content: string;
};

export function parseVariants(json: string): CampaignVariant[] {
  try {
    const parsed = JSON.parse(json || "[]") as CampaignVariant[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createCampaignFromBrief(opts: {
  brief: string;
  linkUrl?: string;
  aiSlug?: string;
  imageMode?: ImageMode;
  createdById?: string;
}) {
  const ai = await getAIService(opts.aiSlug || "auto");
  const pack = await ai.generateSocialCampaign({
    brief: opts.brief,
    linkUrl: opts.linkUrl || undefined,
  });
  const image = await resolveCampaignImage(pack.imagePrompt, opts.imageMode || "opensource");
  const providerLabel = opts.aiSlug || (await getAIProviderLabel());

  return prisma.socialCampaign.create({
    data: {
      title: pack.title,
      brief: opts.brief,
      status: "READY",
      aiProvider: providerLabel,
      linkUrl: opts.linkUrl || null,
      imageUrl: image.url,
      imageSource: image.source,
      imageCredit: image.credit,
      imagePrompt: image.prompt,
      variantsJson: JSON.stringify(pack.variants),
      createdById: opts.createdById || null,
    },
  });
}

export async function updateCampaignVariants(
  campaignId: string,
  variants: CampaignVariant[],
  extras?: { title?: string; linkUrl?: string | null; imageUrl?: string | null },
) {
  return prisma.socialCampaign.update({
    where: { id: campaignId },
    data: {
      variantsJson: JSON.stringify(variants),
      ...(extras?.title ? { title: extras.title } : {}),
      ...(extras?.linkUrl !== undefined ? { linkUrl: extras.linkUrl } : {}),
      ...(extras?.imageUrl !== undefined ? { imageUrl: extras.imageUrl } : {}),
      status: "READY",
    },
  });
}

/** Queue SocialPost rows from campaign variants (pending approval or approved). */
export async function queueCampaignSocialPosts(
  campaignId: string,
  status: "PENDING_APPROVAL" | "APPROVED" = "PENDING_APPROVAL",
  approverId?: string,
) {
  const campaign = await prisma.socialCampaign.findUniqueOrThrow({ where: { id: campaignId } });
  const variants = parseVariants(campaign.variantsJson);

  const created = [];
  for (const v of variants) {
    const post = await prisma.socialPost.create({
      data: {
        campaignId,
        platform: String(v.platform).toUpperCase(),
        content: v.content,
        mediaUrl: campaign.imageUrl,
        status,
        approverId: status === "APPROVED" ? approverId || null : null,
      },
    });
    created.push(post);
  }

  await prisma.socialCampaign.update({
    where: { id: campaignId },
    data: { status: status === "APPROVED" ? "APPROVED" : "QUEUED" },
  });

  return created;
}

/** Confirm and publish all platforms for a campaign in one action. */
export async function postCampaignToSocials(campaignId: string, approverId: string) {
  const campaign = await prisma.socialCampaign.findUniqueOrThrow({
    where: { id: campaignId },
    include: { posts: true },
  });

  let posts = campaign.posts.filter((p) =>
    ["PENDING_APPROVAL", "APPROVED", "FAILED", "DRAFT"].includes(p.status),
  );

  if (!posts.length) {
    posts = await queueCampaignSocialPosts(campaignId, "APPROVED", approverId);
  } else {
    for (const p of posts) {
      await prisma.socialPost.update({
        where: { id: p.id },
        data: { status: "APPROVED", approverId, mediaUrl: campaign.imageUrl },
      });
    }
  }

  await prisma.socialCampaign.update({
    where: { id: campaignId },
    data: { status: "POSTING" },
  });

  const results: { platform: string; ok: boolean; localOnly?: boolean; error?: string }[] = [];
  for (const p of posts) {
    const result = await publishSocialPost(p.id);
    results.push({
      platform: p.platform,
      ok: result.ok,
      localOnly: "localOnly" in result ? Boolean(result.localOnly) : false,
      error: result.ok ? undefined : "error" in result ? result.error : "failed",
    });
  }

  const allOk = results.every((r) => r.ok);
  await prisma.socialCampaign.update({
    where: { id: campaignId },
    data: { status: allOk ? "POSTED" : "PARTIAL" },
  });

  return { results, allOk };
}
