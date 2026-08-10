import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { MEMBER_COOKIE } from "@/lib/billing/plan";
import { verifyMemberToken } from "@/lib/billing/membership";
import { createBillingPortalSession } from "@/lib/billing/stripe";

export async function POST(req: Request) {
  const jar = await cookies();
  let email = verifyMemberToken(jar.get(MEMBER_COOKIE)?.value);

  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string };
    if (body.email) email = body.email.toLowerCase();
  } catch {
    /* ignore */
  }

  if (!email) {
    return NextResponse.json({ error: "Not signed in as Plus member" }, { status: 401 });
  }

  const membership = await prisma.membership.findUnique({ where: { email } });
  if (!membership?.stripeCustomerId) {
    return NextResponse.json(
      { error: "No Stripe customer on file (stub members manage locally)" },
      { status: 400 },
    );
  }

  const result = await createBillingPortalSession(membership.stripeCustomerId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ url: result.url });
}
