import Link from "next/link";
import type { Metadata } from "next";
import { PLUS_PLAN } from "@/lib/billing/plan";
import { getReaderMembership } from "@/lib/billing/membership";
import { isStripeConfigured } from "@/lib/billing/stripe";
import { allowBillingStub } from "@/lib/env/runtime";
import { PlusCheckoutForm } from "@/components/billing/plus-checkout-form";
import { ManageBillingButton } from "@/components/billing/manage-billing-button";

export const metadata: Metadata = {
  title: "Habari Mali Plus",
  description: PLUS_PLAN.tagline,
};

export default async function PlusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const member = await getReaderMembership();
  const stripeReady = await isStripeConfigured();
  const stubOk = allowBillingStub();

  return (
    <div className="container-site py-12 max-w-3xl">
      <div className="eyebrow">Membership</div>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-5xl tracking-tight">
        {PLUS_PLAN.name}
      </h1>
      <p className="mt-4 text-lg text-muted leading-relaxed">{PLUS_PLAN.tagline}</p>

      <div className="mt-6 flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-4xl">{PLUS_PLAN.priceLabel}</span>
        <span className="text-muted">/ {PLUS_PLAN.intervalLabel}</span>
      </div>
      <p className="mt-2 text-sm text-muted">
        Cancel anytime. Property and business <strong className="text-ink">news stays free</strong> for everyone —
        Plus is optional support with a few comforts.
      </p>

      {(sp.welcome === "1" || member.isPlus) && (
        <p className="mt-6 border border-teal bg-teal/10 px-4 py-3 text-sm">
          You’re on Plus{member.email ? ` as ${member.email}` : ""}. Enjoy fewer ads and early fiction.
          Explore the{" "}
          <Link href="/blog?shelf=fiction" className="underline text-teal-deep">
            fiction shelf
          </Link>
          .
        </p>
      )}
      {sp.canceled === "1" && (
        <p className="mt-6 border border-line px-4 py-3 text-sm text-muted">
          Checkout canceled — no charge.
        </p>
      )}

      <ul className="mt-10 space-y-4">
        {PLUS_PLAN.perks.map((p) => (
          <li key={p.title} className="border border-line bg-paper p-4">
            <div className="font-medium">{p.title}</div>
            <p className="mt-1 text-sm text-muted leading-relaxed">{p.detail}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 border border-line bg-paper-deep/40 p-6">
        {member.isPlus ? (
          <div className="space-y-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl">Manage membership</h2>
            <p className="text-sm text-muted">
              Active until{" "}
              {member.membership?.currentPeriodEnd
                ? member.membership.currentPeriodEnd.toLocaleDateString()
                : "renewal"}
              .
            </p>
            {member.membership?.stripeCustomerId ? (
              <ManageBillingButton />
            ) : (
              <p className="text-xs text-muted">
                Local/stub membership — add Stripe under Admin → Integrations for card billing &amp;
                portal.
              </p>
            )}
          </div>
        ) : stripeReady || stubOk ? (
          <>
            <h2 className="font-[family-name:var(--font-display)] text-2xl mb-4">Join Plus</h2>
            <PlusCheckoutForm stubHint={!stripeReady && stubOk} />
          </>
        ) : (
          <div className="space-y-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl">Coming online shortly</h2>
            <p className="text-sm text-muted leading-relaxed">
              Card checkout is being connected. News stays free — join the{" "}
              <Link href="/newsletter" className="underline text-teal-deep">
                newsletter
              </Link>{" "}
              meanwhile, or check back once Stripe is live.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
