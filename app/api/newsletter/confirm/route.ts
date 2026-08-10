import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/newsletter?confirm=missing", req.url));
  }
  const sub = await prisma.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!sub) {
    return NextResponse.redirect(new URL("/newsletter?confirm=invalid", req.url));
  }
  await prisma.newsletterSubscriber.update({
    where: { id: sub.id },
    data: { isConfirmed: true },
  });
  return NextResponse.redirect(new URL("/newsletter?confirm=ok", req.url));
}
