import type { CampaignVariant } from "@/lib/social/campaigns";

const PLATFORM_META: Record<
  string,
  { label: string; frame: string; handle: string; limit?: number }
> = {
  LINKEDIN: {
    label: "LinkedIn",
    frame: "bg-[#f3f2ef] border-[#ddd]",
    handle: "Habari Mali",
    limit: 3000,
  },
  FACEBOOK: {
    label: "Facebook",
    frame: "bg-[#f0f2f5] border-[#ccd0d5]",
    handle: "Habari Mali",
    limit: 2000,
  },
  INSTAGRAM: {
    label: "Instagram",
    frame: "bg-white border-[#dbdbdb]",
    handle: "@habarimali",
    limit: 2200,
  },
  X: {
    label: "X",
    frame: "bg-white border-[#cfd9de]",
    handle: "@HabariMali",
    limit: 280,
  },
  WHATSAPP: {
    label: "WhatsApp",
    frame: "bg-[#e5ddd5] border-[#cfc5b8]",
    handle: "Share",
    limit: 1000,
  },
  TELEGRAM: {
    label: "Telegram",
    frame: "bg-[#dfefff] border-[#b5d4f0]",
    handle: "Habari Mali channel",
    limit: 2000,
  },
};

export function PlatformPreviewCard({
  variant,
  imageUrl,
  imageCredit,
}: {
  variant: CampaignVariant;
  imageUrl?: string | null;
  imageCredit?: string | null;
}) {
  const platform = String(variant.platform).toUpperCase();
  const meta = PLATFORM_META[platform] || {
    label: platform,
    frame: "bg-paper border-line",
    handle: "Habari Mali",
  };
  const over =
    meta.limit && variant.content.length > meta.limit
      ? ` · ${variant.content.length}/${meta.limit} (over)`
      : meta.limit
        ? ` · ${variant.content.length}/${meta.limit}`
        : "";

  return (
    <article className={`border ${meta.frame} overflow-hidden`}>
      <div className="px-3 py-2 text-[0.65rem] uppercase tracking-wider text-muted border-b border-black/5 flex justify-between gap-2">
        <span>{meta.label} preview</span>
        <span>{over}</span>
      </div>
      <div className="p-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 rounded-full bg-teal text-paper text-xs flex items-center justify-center">
            MI
          </div>
          <div>
            <div className="text-sm font-medium leading-tight">{meta.handle}</div>
            <div className="text-[0.65rem] text-muted">Just now · Habari Mali</div>
          </div>
        </div>
        <pre className="whitespace-pre-wrap text-sm font-[family-name:var(--font-body)] leading-relaxed mb-3">
          {variant.content}
        </pre>
        {imageUrl && platform !== "WHATSAPP" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className={`w-full object-cover ${platform === "INSTAGRAM" ? "aspect-square" : "aspect-[16/9]"}`}
          />
        )}
        {imageCredit && (
          <p className="mt-2 text-[0.65rem] text-muted">{imageCredit}</p>
        )}
      </div>
    </article>
  );
}
