import { NextResponse } from "next/server";
import { runSocialScheduler } from "@/lib/social/jobs";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await runSocialScheduler();
  return NextResponse.json({ ok: true, result });
}

export async function GET(req: Request) {
  return POST(req);
}
