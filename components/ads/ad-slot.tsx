import { getAdProvider, type AdSlot } from "@/lib/ads/provider";
import { adsGloballyEnabled, getActiveAdForPlacement } from "@/lib/ads/inventory";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";
import { AdTracker } from "@/components/ads/ad-tracker";
import { AdSenseUnit } from "@/components/ads/adsense";
import { getReaderMembership } from "@/lib/billing/membership";

export async function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlot;
  className?: string;
}) {
  const enabled = await adsGloballyEnabled();
  if (!enabled) return null;

  // Plus perk: hide noisy slots (news stays free; we just show fewer ads)
  const member = await getReaderMembership();
  if (member.isPlus && (placement === "SIDEBAR" || placement === "IN_ARTICLE" || placement === "MOBILE")) {
    return null;
  }

  const direct = await getActiveAdForPlacement(placement);
  if (direct) {
    const creative = direct.htmlSnippet ? (
      <div dangerouslySetInnerHTML={{ __html: direct.htmlSnippet }} />
    ) : direct.imageUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={direct.imageUrl} alt={direct.name} className="mx-auto max-h-28 object-contain" />
    ) : (
      <div className="block text-center text-sm text-teal-deep underline">{direct.name}</div>
    );

    return (
      <aside
        className={`border border-line bg-paper-deep/30 p-3 ${className}`}
        data-ad-placement={placement}
        data-ad-id={direct.id}
        aria-label="Advertisement"
      >
        <div className="text-[0.6rem] uppercase tracking-[0.16em] text-muted mb-2">Advertisement</div>
        <AdTracker adId={direct.id} targetUrl={direct.targetUrl}>
          {creative}
        </AdTracker>
      </aside>
    );
  }

  const adsense = await getAdSenseConfig();
  const slotId = adsense.slots[placement];
  if (adsense.enabled && slotId) {
    return (
      <aside className={`min-h-[90px] ${className}`} aria-label="Advertisement">
        <div className="text-[0.6rem] uppercase tracking-[0.16em] text-muted mb-2 text-center">
          Advertisement
        </div>
        <AdSenseUnit clientId={adsense.clientId} slotId={slotId} />
      </aside>
    );
  }

  const ads = getAdProvider();
  if (ads.isEnabled() && ads.getClientId()) {
    // Client configured but no per-slot ID yet — show labeled placeholder for ops
    return (
      <div
        className={`border border-dashed border-line text-[0.65rem] uppercase tracking-widest text-muted flex items-center justify-center py-6 ${className}`}
      >
        AdSense ready · set slot ID for {placement.replace("_", " ")} in Admin → Ads
      </div>
    );
  }

  return (
    <div
      className={`border border-dashed border-line text-[0.65rem] uppercase tracking-widest text-muted flex items-center justify-center py-6 ${className}`}
      aria-hidden
    >
      Ad slot · {placement.replace("_", " ")}
    </div>
  );
}
