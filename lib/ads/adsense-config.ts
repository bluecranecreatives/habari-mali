import { prisma } from "@/lib/db";
import type { AdSlot } from "@/lib/ads/provider";

const SLOT_SETTING_KEYS: Record<AdSlot, string> = {
  HEADER: "ads.adsense.slot.HEADER",
  LEADERBOARD: "ads.adsense.slot.LEADERBOARD",
  IN_ARTICLE: "ads.adsense.slot.IN_ARTICLE",
  SIDEBAR: "ads.adsense.slot.SIDEBAR",
  MOBILE: "ads.adsense.slot.MOBILE",
};

export async function getAdSenseConfig() {
  const clientFromEnv = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";
  const rows = await prisma.setting.findMany({
    where: {
      key: {
        in: ["ads.adsense.client", ...Object.values(SLOT_SETTING_KEYS)],
      },
    },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const clientId = map["ads.adsense.client"] || clientFromEnv;

  const slots: Partial<Record<AdSlot, string>> = {};
  for (const [placement, key] of Object.entries(SLOT_SETTING_KEYS) as [AdSlot, string][]) {
    if (map[key]) slots[placement] = map[key];
  }

  return {
    clientId,
    enabled: Boolean(clientId),
    slots,
  };
}

export { SLOT_SETTING_KEYS };
