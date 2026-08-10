import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import { getStripeWebhookSecret } from "@/lib/billing/stripe";

function verifyStripeSignature(payload: string, header: string | null, secret: string) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k, v];
    }),
  ) as { t?: string; v1?: string };
  if (!parts.t || !parts.v1) return false;
  const signed = `${parts.t}.${payload}`;
  const expected = createHmac("sha256", secret).update(signed, "utf8").digest("hex");
  try {
    return timingSafeEqual(Buffer.from(parts.v1), Buffer.from(expected));
  } catch {
    return false;
  }
}

async function upsertFromSubscription(sub: {
  id?: string;
  status?: string;
  customer?: string;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
  metadata?: { tier?: string };
}, email?: string | null) {
  if (!email && !sub.customer) return;
  const periodEnd = sub.current_period_end
    ? new Date(sub.current_period_end * 1000)
    : null;
  const status = sub.status || "incomplete";

  if (email) {
    await prisma.membership.upsert({
      where: { email: email.toLowerCase() },
      update: {
        status,
        stripeCustomerId: sub.customer || undefined,
        stripeSubscriptionId: sub.id || undefined,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
        tier: "plus",
      },
      create: {
        email: email.toLowerCase(),
        status,
        stripeCustomerId: sub.customer || null,
        stripeSubscriptionId: sub.id || null,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
        tier: "plus",
      },
    });
    return;
  }

  if (sub.customer) {
    await prisma.membership.updateMany({
      where: { stripeCustomerId: sub.customer },
      data: {
        status,
        stripeSubscriptionId: sub.id || undefined,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
      },
    });
  }
}

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = await getStripeWebhookSecret();
  const sig = req.headers.get("stripe-signature");

  // Allow unsigned in stub/dev only when no webhook secret configured
  if (secret && !verifyStripeSignature(raw, sig, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const obj = (event.data?.object || {}) as Record<string, unknown>;

  if (event.type === "checkout.session.completed") {
    const email =
      (obj.customer_email as string) ||
      (obj.customer_details as { email?: string } | undefined)?.email ||
      (obj.client_reference_id as string) ||
      null;
    const subId = obj.subscription as string | undefined;
    const customer = obj.customer as string | undefined;
    if (email) {
      await prisma.membership.upsert({
        where: { email: email.toLowerCase() },
        update: {
          status: "active",
          stripeCustomerId: customer || undefined,
          stripeSubscriptionId: subId || undefined,
          tier: "plus",
        },
        create: {
          email: email.toLowerCase(),
          status: "active",
          stripeCustomerId: customer || null,
          stripeSubscriptionId: subId || null,
          tier: "plus",
        },
      });
    }
  }

  if (
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.deleted"
  ) {
    const email =
      (obj.metadata as { email?: string } | undefined)?.email ||
      null;
    await upsertFromSubscription(
      {
        id: obj.id as string | undefined,
        status: event.type === "customer.subscription.deleted" ? "canceled" : (obj.status as string),
        customer: obj.customer as string | undefined,
        current_period_end: obj.current_period_end as number | undefined,
        cancel_at_period_end: obj.cancel_at_period_end as boolean | undefined,
      },
      email,
    );
  }

  return NextResponse.json({ received: true });
}
