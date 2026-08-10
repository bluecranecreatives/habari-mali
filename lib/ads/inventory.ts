import { prisma } from "@/lib/db";
import type { AdSlot } from "@/lib/ads/provider";

export async function getActiveAdForPlacement(placement: AdSlot) {
  const now = new Date();
  const ads = await prisma.advertisement.findMany({
    where: {
      placement,
      isActive: true,
      OR: [{ startAt: null }, { startAt: { lte: now } }],
    },
    include: { campaign: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    ads.find((ad) => {
      if (ad.endAt && ad.endAt < now) return false;
      if (ad.campaign && !ad.campaign.isActive) return false;
      return true;
    }) ?? null
  );
}

export async function adsGloballyEnabled() {
  const row = await prisma.setting.findUnique({ where: { key: "ads.enabled" } });
  if (!row) return true;
  return row.value !== "false" && row.value !== "0";
}
