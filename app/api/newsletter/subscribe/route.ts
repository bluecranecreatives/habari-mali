import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { trackEvent } from "@/lib/analytics";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";
import { siteUrl } from "@/lib/utils";

const schema = z.object({
  email: z.string().email(),
  topics: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`newsletter:subscribe:${ip}`, { limit: 8, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  try {
    const body = schema.parse(await req.json());
    const email = body.email.toLowerCase();
    const row = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { topics: JSON.stringify(body.topics || []) },
      create: {
        email,
        topics: JSON.stringify(body.topics || []),
        isConfirmed: false,
      },
    });

    // Soft double-opt-in: mark confirmed when no outbound mailer is configured,
    // otherwise leave unconfirmed until /api/newsletter/confirm is hit.
    const { isEmailConfigured } = await import("@/lib/email");
    const hasMailer = await isEmailConfigured();
    if (!hasMailer && !row.isConfirmed) {
      await prisma.newsletterSubscriber.update({
        where: { id: row.id },
        data: { isConfirmed: true },
      });
    } else if (hasMailer && !row.isConfirmed) {
      try {
        const { getEmailProvider } = await import("@/lib/email");
        const emailProvider = await getEmailProvider();
        const confirmUrl = siteUrl(`/api/newsletter/confirm?token=${row.unsubscribeToken}`);
        await emailProvider.send({
          to: email,
          subject: "Confirm your Habari Mali newsletter subscription",
          html: `<p>Please confirm your subscription:</p><p><a href="${confirmUrl}">Confirm email</a></p><p>If you did not request this, ignore this message.</p>`,
        });
      } catch {
        // Fall back so local/dev is not blocked
        await prisma.newsletterSubscriber.update({
          where: { id: row.id },
          data: { isConfirmed: true },
        });
      }
    }

    await trackEvent({ type: "newsletter_subscribe", path: "/newsletter" });
    return NextResponse.json({
      ok: true,
      needsConfirmation: hasMailer,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid request" },
      { status: 400 },
    );
  }
}
