import { prisma } from "@/lib/db";
import { getAIService } from "@/lib/ai";
import { siteUrl } from "@/lib/utils";

export async function runSocialScheduler() {
  const due = await prisma.socialPost.findMany({
    where: {
      status: { in: ["APPROVED", "SCHEDULED"] },
      OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }],
    },
    take: 20,
  });

  let published = 0;
  for (const post of due) {
    // Platform connectors are abstracted; without credentials we mark as published-local.
    const hasConnector = false;
    if (!hasConnector) {
      await prisma.socialPost.update({
        where: { id: post.id },
        data: {
          status: "PUBLISHED",
          publishedAt: new Date(),
          errorMessage: "No social connector configured — marked published in CMS only",
        },
      });
      published += 1;
    }
  }

  await prisma.scheduledJob.updateMany({
    where: { name: "social" },
    data: { lastRunAt: new Date(), lastStatus: `ok:published=${published}` },
  });
  return { published };
}

export async function generateNewsletterDraft() {
  const articles = await prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 8,
  });
  const ai = getAIService();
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
