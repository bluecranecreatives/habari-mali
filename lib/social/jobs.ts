import { prisma } from "@/lib/db";
import { getAIService } from "@/lib/ai";
import { getSocialConnector } from "@/lib/social/connectors";
import { siteUrl } from "@/lib/utils";

export async function publishSocialPost(postId: string) {
  const post = await prisma.socialPost.findUnique({
    where: { id: postId },
    include: { article: true },
  });
  if (!post) {
    return { ok: false as const, error: "Social post not found" };
  }
  const liveAlready =
    post.status === "PUBLISHED" &&
    post.publishedAt &&
    post.externalPostId &&
    !post.errorMessage?.includes("CMS only");
  if (liveAlready) {
    return { ok: true as const, already: true, externalId: post.externalPostId || undefined };
  }

  const connector = await getSocialConnector();
  if (!connector.supports(post.platform) && connector.configured) {
    await prisma.socialPost.update({
      where: { id: post.id },
      data: {
        status: "FAILED",
        errorMessage: `${post.platform} is not supported by ${connector.name} — copy caption manually`,
      },
    });
    return { ok: false as const, error: `${post.platform} unsupported by connector` };
  }

  const mediaUrl = post.mediaUrl || post.article?.featuredImageUrl || null;
  const url = post.article ? siteUrl(`/article/${post.article.slug}`) : null;

  const result = await connector.publish({
    platform: post.platform,
    content: post.content,
    url,
    mediaUrl,
    scheduledAt: post.scheduledAt,
  });

  if (!result.ok) {
    await prisma.socialPost.update({
      where: { id: post.id },
      data: {
        status: "FAILED",
        errorMessage: result.error || "Publish failed",
        externalPostId: result.externalId || null,
      },
    });
    return { ok: false as const, error: result.error || "Publish failed" };
  }

  await prisma.socialPost.update({
    where: { id: post.id },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
      externalPostId: result.externalId || null,
      errorMessage: result.localOnly
        ? result.error || "No social connector configured — marked published in CMS only"
        : null,
    },
  });

  return {
    ok: true as const,
    localOnly: Boolean(result.localOnly),
    externalId: result.externalId,
  };
}

export async function runSocialScheduler() {
  const due = await prisma.socialPost.findMany({
    where: {
      status: { in: ["APPROVED", "SCHEDULED"] },
      OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }],
    },
    take: 20,
    orderBy: { createdAt: "asc" },
  });

  let published = 0;
  let failed = 0;
  let localOnly = 0;

  for (const post of due) {
    const result = await publishSocialPost(post.id);
    if (result.ok) {
      published += 1;
      if ("localOnly" in result && result.localOnly) localOnly += 1;
    } else {
      failed += 1;
    }
  }

  const status = `ok:published=${published},failed=${failed},localOnly=${localOnly}`;
  await prisma.scheduledJob.updateMany({
    where: { name: "social" },
    data: { lastRunAt: new Date(), lastStatus: status },
  });
  return { published, failed, localOnly };
}

export async function generateNewsletterDraft() {
  const articles = await prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 8,
  });
  const ai = await getAIService();
  const draft = await ai.generateNewsletter({
    articles: articles.map((a) => ({
      title: a.title,
      excerpt: a.excerpt || a.subtitle || "",
      url: siteUrl(`/article/${a.slug}`),
    })),
  });
  const row = await prisma.newsletterDraft.create({
    data: {
      subject: draft.subject,
      bodyHtml: draft.bodyHtml,
      status: "draft",
    },
  });
  await prisma.scheduledJob.updateMany({
    where: { name: "newsletter-draft" },
    data: { lastRunAt: new Date(), lastStatus: `ok:draft=${row.id}` },
  });
  return row;
}

export async function sendNewsletterDraft(draftId: string) {
  const draft = await prisma.newsletterDraft.findUniqueOrThrow({ where: { id: draftId } });
  if (draft.status === "sent") {
    return { sent: 0, failed: 0, already: true as const };
  }

  const subscribers = await prisma.newsletterSubscriber.findMany({
    where: { isConfirmed: true },
    take: 500,
  });
  if (!subscribers.length) {
    throw new Error("No confirmed subscribers to send to");
  }

  const { getEmailProvider } = await import("@/lib/email");
  const email = await getEmailProvider();
  let sent = 0;
  let failed = 0;

  await prisma.newsletterDraft.update({
    where: { id: draftId },
    data: { status: "sending" },
  });

  for (const sub of subscribers) {
    const result = await email.send({
      to: sub.email,
      subject: draft.subject,
      html: `${draft.bodyHtml}<p style="font-size:12px;color:#666;margin-top:24px">You are receiving this because you subscribed to Habari Mali. <a href="${siteUrl(`/api/newsletter/unsubscribe?token=${sub.unsubscribeToken}`)}">Unsubscribe</a></p>`,
    });
    if (result.ok) sent += 1;
    else failed += 1;
  }

  await prisma.newsletterDraft.update({
    where: { id: draftId },
    data: { status: failed && !sent ? "failed" : "sent" },
  });

  return { sent, failed, already: false as const };
}

export async function runAutopublish() {
  const maxDaily = Number(
    (await prisma.setting.findUnique({ where: { key: "autopost.maxDaily" } }))?.value ||
      "12",
  );
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const publishedToday = await prisma.article.count({
    where: {
      editorialStatus: "PUBLISHED",
      publishedAt: { gte: start },
      aiAssisted: true,
    },
  });
  const remaining = Math.max(0, maxDaily - publishedToday);
  if (remaining === 0) {
    return { published: 0, reason: "daily-cap" };
  }

  const candidates = await prisma.article.findMany({
    where: {
      editorialStatus: "APPROVED",
      claimRisk: { in: ["NONE", "LOW"] },
      category: { allowAutoPublish: true, requireHumanApproval: false },
    },
    take: remaining,
  });

  let published = 0;
  for (const a of candidates) {
    await prisma.article.update({
      where: { id: a.id },
      data: { editorialStatus: "PUBLISHED", publishedAt: new Date() },
    });
    published += 1;
  }

  await prisma.scheduledJob.updateMany({
    where: { name: "autopublish" },
    data: { lastRunAt: new Date(), lastStatus: `ok:published=${published}` },
  });
  return { published };
}
