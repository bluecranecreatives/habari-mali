import { NextResponse } from "next/server";
import { z } from "zod";
import { createPlusCheckoutSession } from "@/lib/billing/stripe";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`billing:checkout:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = schema.parse(await req.json());
    const result = await createPlusCheckoutSession(body.email);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ url: result.url, mode: result.mode });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid request" },
      { status: 400 },
    );
  }
}
