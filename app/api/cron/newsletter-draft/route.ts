import { NextResponse } from "next/server";
import { generateNewsletterDraft } from "@/lib/social/jobs";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const draft = await generateNewsletterDraft();
  return NextResponse.json({ ok: true, draftId: draft.id, subject: draft.subject });
}

export async function GET(req: Request) {
  return POST(req);
}
