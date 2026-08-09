import Link from "next/link";
import { prisma } from "@/lib/db";
import { NewsletterForm } from "@/components/marketing/newsletter-form";

export const metadata = { title: "Newsletter" };

export default async function NewsletterPage() {
  const lists = await prisma.newsletter.findMany({ where: { isActive: true } });
  return (
    <div className="container-site py-12 max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Newsletters</h1>
      <p className="mt-4 text-muted leading-relaxed">
        Daily digests, weekly healthcare briefings, and topic alerts. AI can draft digests from
        published stories; editors approve sends.
      </p>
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
        <p className="text-sm text-paper/70 mt-2 mb-4">Choose email — manage topics anytime.</p>
        <NewsletterForm topics={["healthcare", "medical-research"]} />
      </div>
      <p className="mt-6 text-xs text-muted">
        By subscribing you agree to our <Link href="/privacy" className="underline">Privacy Policy</Link>.
      </p>
    </div>
  );
}
