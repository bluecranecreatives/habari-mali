import { NextResponse } from "next/server";
import { generateNewsletterDraft } from "@/lib/social/jobs";
import { authorizeCron } from "@/lib/security/cron-auth";

export async function POST(req: Request) {
  if (!authorizeCron(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const draft = await generateNewsletterDraft();
  return NextResponse.json({ ok: true, draftId: draft.id, subject: draft.subject });
}

export async function GET(req: Request) {
  return POST(req);
}
