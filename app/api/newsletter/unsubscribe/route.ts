import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";
import { siteRedirectUrl } from "@/lib/utils";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`newsletter:unsub:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = (await req.json()) as { token?: string; email?: string };
    if (body.token) {
      await prisma.newsletterSubscriber.deleteMany({
        where: { unsubscribeToken: body.token },
      });
      return NextResponse.json({ ok: true });
    }
    if (body.email) {
      await prisma.newsletterSubscriber.deleteMany({
        where: { email: body.email.toLowerCase() },
      });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "token or email required" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(siteRedirectUrl("/newsletter?unsubscribed=missing"));
  }
  await prisma.newsletterSubscriber.deleteMany({ where: { unsubscribeToken: token } });
  return NextResponse.redirect(siteRedirectUrl("/newsletter?unsubscribed=1"));
}
