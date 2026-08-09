import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { trackEvent } from "@/lib/analytics";

const schema = z.object({
  email: z.string().email(),
  topics: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    await prisma.newsletterSubscriber.upsert({
      where: { email: body.email.toLowerCase() },
      update: { topics: JSON.stringify(body.topics || []) },
      create: {
        email: body.email.toLowerCase(),
        topics: JSON.stringify(body.topics || []),
      },
    });
    await trackEvent({ type: "newsletter_subscribe", path: "/newsletter" });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid request" },
      { status: 400 },
    );
  }
}
