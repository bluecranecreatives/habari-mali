import { getAdProvider, type AdSlot } from "@/lib/ads/provider";

export function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlot;
  className?: string;
}) {
  const ads = getAdProvider();
  if (!ads.isEnabled()) {
    return (
      <div
        className={`border border-dashed border-line text-[0.65rem] uppercase tracking-widest text-muted flex items-center justify-center py-6 ${className}`}
        aria-hidden
      >
        Ad slot · {placement.replace("_", " ")}
      </div>
    );
  }

  return (
    <div className={`min-h-[90px] flex items-center justify-center bg-paper-deep/40 ${className}`}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ads.getClientId() || undefined}
        data-ad-slot={placement}
        data-ad-format="auto"
      />
    </div>
  );
}
