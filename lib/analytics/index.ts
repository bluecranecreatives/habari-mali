import { prisma } from "@/lib/db";

export async function trackEvent(input: {
  type: string;
  path?: string;
  articleId?: string;
  referrer?: string;
  sessionId?: string;
  meta?: Record<string, unknown>;
  userAgent?: string;
}) {
  await prisma.analyticsEvent.create({
    data: {
      type: input.type,
      path: input.path,
      articleId: input.articleId,
      referrer: input.referrer,
      sessionId: input.sessionId,
      userAgent: input.userAgent,
      meta: input.meta ? JSON.stringify(input.meta) : undefined,
    },
  });
}

export async function getAnalyticsSummary(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const events = await prisma.analyticsEvent.findMany({
    where: { createdAt: { gte: since } },
  });
  const pageViews = events.filter((e) => e.type === "page_view").length;
  const uniqueSessions = new Set(events.map((e) => e.sessionId).filter(Boolean)).size;
  const byPath: Record<string, number> = {};
  for (const e of events) {
    if (e.path) byPath[e.path] = (byPath[e.path] || 0) + 1;
  }
  const topPaths = Object.entries(byPath)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([path, count]) => ({ path, count }));

  const newsletterSignups = events.filter((e) => e.type === "newsletter_subscribe").length;
  const affiliateClicks = events.filter((e) => e.type === "affiliate_click").length;

  return {
    pageViews,
    uniqueSessions,
    newsletterSignups,
    affiliateClicks,
    topPaths,
    totalEvents: events.length,
  };
}
