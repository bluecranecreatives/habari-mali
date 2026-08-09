import { NextResponse } from "next/server";
import { z } from "zod";
import { trackEvent } from "@/lib/analytics";

const schema = z.object({
  type: z.string().min(1),
  path: z.string().optional(),
  articleId: z.string().optional(),
  referrer: z.string().optional(),
  sessionId: z.string().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    await trackEvent({
      ...body,
      userAgent: req.headers.get("user-agent") || undefined,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }
}
