import { prisma } from "@/lib/db";
import { estimatedEarnings, formatUsd } from "@/lib/ads/earnings";

export async function getAdPerformanceReport(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const ads = await prisma.advertisement.findMany({
    orderBy: [{ impressions: "desc" }, { createdAt: "desc" }],
  });

  const events = await prisma.analyticsEvent.findMany({
    where: {
      createdAt: { gte: since },
      type: { in: ["ad_impression", "ad_click"] },
    },
    orderBy: { createdAt: "asc" },
  });

  const byDay: Record<string, { impressions: number; clicks: number }> = {};
  for (const e of events) {
    const day = e.createdAt.toISOString().slice(0, 10);
    if (!byDay[day]) byDay[day] = { impressions: 0, clicks: 0 };
    if (e.type === "ad_impression") byDay[day].impressions += 1;
    if (e.type === "ad_click") byDay[day].clicks += 1;
  }

  const daily = Object.entries(byDay)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, ...v }));

  const rows = ads.map((ad) => {
    const earn = estimatedEarnings({
      impressions: ad.impressions,
      clicks: ad.clicks,
      cpmRate: ad.cpmRate,
      cpcRate: ad.cpcRate,
    });
    return {
      id: ad.id,
      name: ad.name,
      placement: ad.placement,
      isActive: ad.isActive,
      impressions: ad.impressions,
      clicks: ad.clicks,
      ctr: earn.ctr,
      cpmRate: ad.cpmRate,
      cpcRate: ad.cpcRate,
      budgetCap: ad.budgetCap,
      cpmRevenue: earn.cpmRevenue,
      cpcRevenue: earn.cpcRevenue,
      blendedRevenue: earn.blendedRevenue,
      budgetUsedPct:
        ad.budgetCap && ad.budgetCap > 0
          ? Math.min(100, Math.round((earn.blendedRevenue / ad.budgetCap) * 100))
          : null,
    };
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.impressions += r.impressions;
      acc.clicks += r.clicks;
      acc.revenue += r.blendedRevenue;
      acc.cpmRevenue += r.cpmRevenue;
      acc.cpcRevenue += r.cpcRevenue;
      return acc;
    },
    { impressions: 0, clicks: 0, revenue: 0, cpmRevenue: 0, cpcRevenue: 0 },
  );

  const eventImpressions = events.filter((e) => e.type === "ad_impression").length;
  const eventClicks = events.filter((e) => e.type === "ad_click").length;

  return {
    days,
    rows,
    totals: {
      ...totals,
      ctr: totals.impressions > 0 ? Math.round((totals.clicks / totals.impressions) * 10000) / 100 : 0,
    },
    periodEvents: { impressions: eventImpressions, clicks: eventClicks },
    daily,
    formatUsd,
  };
}
