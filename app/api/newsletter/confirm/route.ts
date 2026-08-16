import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { siteRedirectUrl } from "@/lib/utils";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(siteRedirectUrl("/newsletter?confirm=missing"));
  }
  const sub = await prisma.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!sub) {
    return NextResponse.redirect(siteRedirectUrl("/newsletter?confirm=invalid"));
  }
  await prisma.newsletterSubscriber.update({
    where: { id: sub.id },
    data: { isConfirmed: true },
  });
  return NextResponse.redirect(siteRedirectUrl("/newsletter?confirm=ok"));
}
