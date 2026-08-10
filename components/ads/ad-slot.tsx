import { getAdProvider, type AdSlot } from "@/lib/ads/provider";
import { adsGloballyEnabled, getActiveAdForPlacement } from "@/lib/ads/inventory";

export async function AdSlot({
  placement,
  className = "",
}: {
  placement: AdSlot;
  className?: string;
}) {
  const enabled = await adsGloballyEnabled();
  if (!enabled) return null;

  const direct = await getActiveAdForPlacement(placement);
  if (direct) {
    return (
      <aside
        className={`border border-line bg-paper-deep/30 p-3 ${className}`}
        data-ad-placement={placement}
        aria-label="Advertisement"
      >
        <div className="text-[0.6rem] uppercase tracking-[0.16em] text-muted mb-2">Advertisement</div>
        {direct.htmlSnippet ? (
          <div dangerouslySetInnerHTML={{ __html: direct.htmlSnippet }} />
        ) : direct.imageUrl ? (
          <a href={direct.targetUrl || "#"} rel="sponsored noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={direct.imageUrl} alt={direct.name} className="mx-auto max-h-28 object-contain" />
          </a>
        ) : (
          <a
            href={direct.targetUrl || "#"}
            rel="sponsored noopener noreferrer"
            className="block text-center text-sm text-teal-deep underline"
          >
            {direct.name}
          </a>
        )}
      </aside>
    );
  }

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
