import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { memberCookieOptions, signMemberToken } from "@/lib/billing/membership";
import { allowBillingStub } from "@/lib/env/runtime";
import { siteRedirectUrl } from "@/lib/utils";

/** Dev-only activation when Stripe keys are not configured. Blocked in production. */
export async function GET(req: Request) {
  if (!allowBillingStub()) {
    return NextResponse.json(
      { error: "Stub billing disabled in production. Configure Stripe." },
      { status: 403 },
    );
  }

  const email = new URL(req.url).searchParams.get("email")?.toLowerCase();
  if (!email) return NextResponse.redirect(siteRedirectUrl("/plus?error=email"));

  const end = new Date();
  end.setMonth(end.getMonth() + 1);
  await prisma.membership.upsert({
    where: { email },
    update: { status: "active", currentPeriodEnd: end, tier: "plus" },
    create: { email, status: "active", currentPeriodEnd: end, tier: "plus" },
  });

  const res = NextResponse.redirect(siteRedirectUrl("/plus?welcome=1&mode=stub"));
  const opts = memberCookieOptions(signMemberToken(email));
  res.cookies.set(opts.name, opts.value, opts);
  return res;
}
