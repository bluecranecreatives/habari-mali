import { NextResponse } from "next/server";
import { z } from "zod";
import { trackEvent } from "@/lib/analytics";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const schema = z.object({
  type: z.string().min(1),
  path: z.string().optional(),
  articleId: z.string().optional(),
  referrer: z.string().optional(),
  sessionId: z.string().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`analytics:${ip}`, { limit: 120, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }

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
