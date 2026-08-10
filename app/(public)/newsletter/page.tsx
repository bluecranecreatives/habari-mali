import Link from "next/link";
import { prisma } from "@/lib/db";
import { NewsletterForm } from "@/components/marketing/newsletter-form";

export const metadata = { title: "Newsletter" };

export default async function NewsletterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lists = await prisma.newsletter.findMany({ where: { isActive: true } });
  const confirm = typeof sp.confirm === "string" ? sp.confirm : "";
  const unsubscribed = typeof sp.unsubscribed === "string" ? sp.unsubscribed : "";

  return (
    <div className="container-site py-12 max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Newsletters</h1>
      <p className="mt-4 text-muted leading-relaxed">
        Daily digests, weekly healthcare briefings, and topic alerts. AI can draft digests from
        published stories; editors approve sends.
      </p>

      {confirm === "ok" && (
        <p className="mt-4 border border-teal bg-teal/10 px-4 py-3 text-sm">
          Subscription confirmed. Thank you.
        </p>
      )}
      {(confirm === "invalid" || confirm === "missing") && (
        <p className="mt-4 border border-line px-4 py-3 text-sm text-muted">
          Confirmation link was invalid or expired. Subscribe again below.
        </p>
      )}
      {unsubscribed === "1" && (
        <p className="mt-4 border border-line px-4 py-3 text-sm">
          You have been unsubscribed.
        </p>
      )}

      <div className="mt-8 space-y-6">
        {lists.map((n) => (
          <div key={n.id} className="border border-line p-5">
            <h2 className="font-[family-name:var(--font-display)] text-2xl">{n.name}</h2>
            <p className="text-sm text-muted mt-2">{n.description}</p>
            <p className="text-xs uppercase tracking-wider text-teal-deep mt-2">{n.frequency}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 bg-ink text-paper p-6">
        <h3 className="font-[family-name:var(--font-display)] text-2xl">Subscribe</h3>
        <p className="text-sm text-paper/70 mt-2 mb-4">
          We email a confirmation when outbound mail is configured. Manage topics anytime.
        </p>
        <NewsletterForm topics={["healthcare", "medical-research"]} />
      </div>
      <p className="mt-6 text-xs text-muted">
        By subscribing you agree to our{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
