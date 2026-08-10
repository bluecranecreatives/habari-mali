import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { parseVariants } from "@/lib/social/campaigns";
import { PlatformPreviewCard } from "@/components/social/platform-preview";
import { getSocialConnectorStatus } from "@/lib/social/connectors";
import {
  confirmPostCampaign,
  saveStudioCampaign,
} from "@/app/(admin)/admin/actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

export default async function AdminStudioCampaignPage({ params, searchParams }: Props) {
  await requirePermission("social.manage");
  const { id } = await params;
  const sp = await searchParams;
  const campaign = await prisma.socialCampaign.findUnique({
    where: { id },
    include: { posts: { orderBy: { platform: "asc" } } },
  });
  if (!campaign) notFound();

  const variants = parseVariants(campaign.variantsJson);
  const social = await getSocialConnectorStatus();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/studio" className="text-xs text-muted">
          ← Content Studio
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-4xl mt-2">{campaign.title}</h1>
        <p className="text-sm text-muted mt-2">
          Status <strong>{campaign.status}</strong> · AI {campaign.aiProvider || "—"} · Image{" "}
          {campaign.imageSource || "none"}
        </p>
        {sp.saved && <p className="text-sm text-teal-deep mt-2">Edits saved — review previews below.</p>}
        {sp.posted === "1" && (
          <p className="text-sm text-teal-deep mt-2">Posted to social queue / networks.</p>
        )}
        {sp.posted === "partial" && (
          <p className="text-sm text-amber-800 mt-2">
            Some platforms failed — check Admin → Social for errors.
          </p>
        )}
        {sp.error === "confirm" && (
          <p className="text-sm text-amber-800 mt-2">Confirm posting before sending.</p>
        )}
      </div>

      <aside className="border border-line bg-paper-deep/40 p-4 text-sm">
        <div className="eyebrow mb-1">Editor brief</div>
        <p className="whitespace-pre-wrap">{campaign.brief}</p>
      </aside>

      <form action={saveStudioCampaign.bind(null, campaign.id)} className="space-y-6">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Title
            <input
              name="title"
              defaultValue={campaign.title}
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Link URL
            <input
              name="linkUrl"
              defaultValue={campaign.linkUrl || ""}
              className="mt-1 w-full border border-line px-3 py-2"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Image URL
            <input
              name="imageUrl"
              defaultValue={campaign.imageUrl || ""}
              className="mt-1 w-full border border-line px-3 py-2"
            />
            {campaign.imageCredit && (
              <span className="text-xs text-muted mt-1 block">{campaign.imageCredit}</span>
            )}
          </label>
        </div>

        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">
            Edit copy per platform
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {variants.map((v) => (
              <label key={v.platform} className="text-sm border border-line bg-paper p-3 block">
                {v.platform}
                <textarea
                  name={`content_${v.platform}`}
                  rows={6}
                  defaultValue={v.content}
                  className="mt-2 w-full border border-line px-3 py-2 text-sm"
                />
              </label>
            ))}
          </div>
          <button className="mt-4 border border-line px-4 py-2 text-xs uppercase tracking-wider">
            Save edits
          </button>
        </div>
      </form>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">
          How it will look
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {variants.map((v) => (
            <PlatformPreviewCard
              key={v.platform}
              variant={v}
              imageUrl={campaign.imageUrl}
              imageCredit={campaign.imageCredit}
            />
          ))}
        </div>
      </section>

      <section className="border border-teal bg-teal/5 p-5 space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Post to socials?</h2>
        <p className="text-sm text-muted max-w-2xl">
          This will approve the pack and send via your social connector
          ({social.provider}
          {social.configured ? ", live" : ", CMS-only until Ayrshare key is set"}). WhatsApp is
          drafted for manual share when the connector cannot send it.
        </p>
        <form action={confirmPostCampaign.bind(null, campaign.id)} className="space-y-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="confirm" value="yes" required className="mt-1" />
            <span>
              Yes — I reviewed the previews and approve posting this campaign to LinkedIn,
              Facebook, Instagram, X, Telegram (and WhatsApp when supported).
            </span>
          </label>
          <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
            Post to all platforms
          </button>
        </form>
      </section>

      {campaign.posts.length > 0 && (
        <section>
          <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Post results</h2>
          <ul className="text-sm space-y-2">
            {campaign.posts.map((p) => (
              <li key={p.id} className="border border-line bg-paper p-3">
                {p.platform} · {p.status}
                {p.errorMessage ? ` — ${p.errorMessage}` : ""}
              </li>
            ))}
          </ul>
          <Link href="/admin/social" className="text-xs text-teal-deep underline mt-2 inline-block">
            Open Social queue
          </Link>
        </section>
      )}
    </div>
  );
}
