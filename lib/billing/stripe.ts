import { getEnabledByDriver, getPrimaryIntegration } from "@/lib/integrations/store";
import { PLUS_PLAN } from "@/lib/billing/plan";
import { allowBillingStub } from "@/lib/env/runtime";
import { siteUrl } from "@/lib/utils";

export type CheckoutResult =
  | { ok: true; url: string; mode: "stripe" | "stub" }
  | { ok: false; error: string };

async function stripeConfig() {
  const row =
    (await getPrimaryIntegration("billing")) ||
    (await getEnabledByDriver("billing", "stripe"));
  return {
    secretKey: row?.secrets.secretKey || process.env.STRIPE_SECRET_KEY || "",
    webhookSecret: row?.secrets.webhookSecret || process.env.STRIPE_WEBHOOK_SECRET || "",
    priceId: row?.config.priceId || process.env.STRIPE_PRICE_ID_PLUS || "",
    publishableKey: row?.config.publishableKey || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
  };
}

export async function isStripeConfigured() {
  const cfg = await stripeConfig();
  return Boolean(cfg.secretKey && cfg.priceId);
}

export async function createPlusCheckoutSession(email: string): Promise<CheckoutResult> {
  const clean = email.trim().toLowerCase();
  if (!clean.includes("@")) return { ok: false, error: "Valid email required" };

  const cfg = await stripeConfig();
  const success = siteUrl("/plus?success=1");
  const cancel = siteUrl("/plus?canceled=1");

  if (!cfg.secretKey || !cfg.priceId) {
    if (!allowBillingStub()) {
      return {
        ok: false,
        error: "Stripe is not configured yet. Plus checkout will open once billing keys are added.",
      };
    }
    // Dev stub: activate membership without Stripe
    const { prisma } = await import("@/lib/db");
    const end = new Date();
    end.setMonth(end.getMonth() + 1);
    await prisma.membership.upsert({
      where: { email: clean },
      update: {
        status: "active",
        tier: "plus",
        currentPeriodEnd: end,
        cancelAtPeriodEnd: false,
      },
      create: {
        email: clean,
        status: "active",
        tier: "plus",
        currentPeriodEnd: end,
      },
    });
    return {
      ok: true,
      mode: "stub",
      url: siteUrl(`/api/billing/activate-stub?email=${encodeURIComponent(clean)}`),
    };
  }

  try {
    const params = new URLSearchParams();
    params.set("mode", "subscription");
    params.set("success_url", `${success}&session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", cancel);
    params.set("customer_email", clean);
    params.set("line_items[0][price]", cfg.priceId);
    params.set("line_items[0][quantity]", "1");
    params.set("allow_promotion_codes", "true");
    params.set("metadata[tier]", "plus");
    params.set("subscription_data[metadata][tier]", "plus");
    params.set("client_reference_id", clean);

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    if (!res.ok) {
      const err = await res.text();
      return { ok: false, error: `Stripe error: ${err.slice(0, 180)}` };
    }
    const data = (await res.json()) as { url?: string };
    if (!data.url) return { ok: false, error: "No checkout URL returned" };
    return { ok: true, mode: "stripe", url: data.url };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Checkout failed" };
  }
}

export async function createBillingPortalSession(customerId: string): Promise<CheckoutResult> {
  const cfg = await stripeConfig();
  if (!cfg.secretKey) return { ok: false, error: "Stripe not configured" };
  try {
    const params = new URLSearchParams();
    params.set("customer", customerId);
    params.set("return_url", siteUrl("/plus"));
    const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    if (!res.ok) return { ok: false, error: "Could not open billing portal" };
    const data = (await res.json()) as { url?: string };
    if (!data.url) return { ok: false, error: "No portal URL" };
    return { ok: true, mode: "stripe", url: data.url };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Portal failed" };
  }
}

export async function getStripeWebhookSecret() {
  return (await stripeConfig()).webhookSecret;
}

export { PLUS_PLAN, stripeConfig };
