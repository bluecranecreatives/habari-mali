import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { MEMBER_COOKIE } from "@/lib/billing/plan";

function cookieSecret() {
  return process.env.NEXTAUTH_SECRET || process.env.INTEGRATION_SECRETS_KEY || "habarimali-dev";
}

export function signMemberToken(email: string) {
  const payload = Buffer.from(email.toLowerCase(), "utf8").toString("base64url");
  const sig = createHmac("sha256", cookieSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyMemberToken(token: string | undefined | null): string | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", cookieSecret()).update(payload).digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    return Buffer.from(payload, "base64url").toString("utf8").toLowerCase();
  } catch {
    return null;
  }
}

export async function getActiveMembershipByEmail(email: string) {
  return prisma.membership.findFirst({
    where: {
      email: email.toLowerCase(),
      status: { in: ["active", "trialing"] },
    },
  });
}

/** Server Components: is the current browser an active Plus member? */
export async function getReaderMembership() {
  const jar = await cookies();
  const email = verifyMemberToken(jar.get(MEMBER_COOKIE)?.value);
  if (!email) return { isPlus: false as const, email: null };
  const row = await getActiveMembershipByEmail(email);
  if (!row) return { isPlus: false as const, email };
  if (row.currentPeriodEnd && row.currentPeriodEnd.getTime() < Date.now()) {
    return { isPlus: false as const, email };
  }
  return { isPlus: true as const, email, membership: row };
}

export function memberCookieOptions(token: string) {
  return {
    name: MEMBER_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    secure: process.env.NODE_ENV === "production",
  };
}
