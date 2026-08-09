import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }
  return NextResponse.json({
    ok: db,
    db,
    providers: {
      ai: process.env.AI_PROVIDER || "stub",
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      newsConfigured: Boolean(process.env.NEWS_API_KEY),
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      adsConfigured: Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
      gaConfigured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
    },
  });
}
