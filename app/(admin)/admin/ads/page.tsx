import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getAdProvider } from "@/lib/ads/provider";

export default async function AdminAdsPage() {
  await requirePermission("ads.manage");
  const ads = await prisma.advertisement.findMany({ include: { campaign: true } });
  const provider = getAdProvider();

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Advertising</h1>
      <p className="text-sm text-muted mb-6">
        AdSense client configured: {provider.isEnabled() ? "yes" : "no (placeholder slots only)"}.
        Sponsored content must be labeled on the public site.
      </p>
      <div className="border border-line bg-paper p-6 text-sm">
        {ads.length === 0
          ? "No direct-sold creatives yet. Use campaigns table / seed for production inventory."
          : ads.map((a) => (
              <div key={a.id} className="mb-3">
                {a.name} · {a.placement} · {a.isActive ? "active" : "off"}
              </div>
            ))}
      </div>
    </div>
  );
}
