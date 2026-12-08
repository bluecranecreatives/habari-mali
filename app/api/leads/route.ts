import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { trackEvent } from "@/lib/analytics";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const ALLOWED_KINDS = ["BUSINESS", "ADVERTISE"] as const;

const schema = z.object({
  kind: z.enum(ALLOWED_KINDS),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional().default(""),
  company: z.string().trim().max(120).optional().default(""),
  intent: z.string().trim().max(40).optional().default(""),
  location: z.string().trim().max(120).optional().default(""),
  budget: z.string().trim().max(80).optional().default(""),
  message: z.string().trim().max(1500).optional().default(""),
  sourcePath: z.string().trim().max(200).optional().default(""),
  sourceTitle: z.string().trim().max(200).optional().default(""),
  consent: z.literal(true),
  website: z.string().max(200).optional().default(""),
});

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] || c,
  );
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`leads:${ip}`, { limit: 4, windowMs: 10 * 60_000 });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many enquiries. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }

  // Honeypot: silently accept so bots do not learn it was blocked.
  if (body.website) return NextResponse.json({ ok: true });

  if (body.kind === "BUSINESS" && !body.intent) {
    return NextResponse.json({ error: "Please choose what the enquiry is about." }, { status: 400 });
  }
  if (body.kind === "ADVERTISE" && !body.company) {
    return NextResponse.json({ error: "Please add your company or organisation." }, { status: 400 });
  }

  const recentDuplicate = await prisma.lead.findFirst({
    where: {
      email: body.email.toLowerCase(),
      kind: body.kind,
      createdAt: { gte: new Date(Date.now() - 10 * 60_000) },
    },
    select: { id: true },
  });
  if (recentDuplicate) return NextResponse.json({ ok: true });

  const lead = await prisma.lead.create({
    data: {
      kind: body.kind,
      name: body.name,
      email: body.email.toLowerCase(),
      phone: body.phone || null,
      company: body.company || null,
      intent: body.intent || null,
      location: body.location || null,
      budget: body.budget || null,
      message: body.message || null,
      sourcePath: body.sourcePath || null,
      sourceTitle: body.sourceTitle || null,
      consent: true,
    },
  });

  try {
    const { getEmailProvider, isEmailConfigured } = await import("@/lib/email");
    if (await isEmailConfigured()) {
      const provider = await getEmailProvider();
    const rows = [
      ["Type", lead.kind],
      ["Name", lead.name],
      ["Email", lead.email],
      ["Phone", lead.phone || "—"],
      ["Company", lead.company || "—"],
      ["Intent", lead.intent || "—"],
      ["Location", lead.location || "—"],
      ["Budget", lead.budget || "—"],
      ["Page", lead.sourcePath || "—"],
      ["Story", lead.sourceTitle || "—"],
      ["Message", lead.message || "—"],
    ]
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#666">${escapeHtml(k)}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
      )
      .join("");
    await provider.send({
      to: process.env.LEADS_EMAIL || "habarimaliafrica@gmail.com",
      subject: `New ${lead.kind.toLowerCase()} enquiry — ${lead.name}`,
      html: `<h2 style="font-family:sans-serif">New enquiry</h2><table style="font-family:sans-serif;font-size:14px">${rows}</table>`,
    });
    }
  } catch {
    // Stored regardless; email is best-effort.
  }

  await trackEvent({ type: "lead_submit", path: body.sourcePath || "/enquiry" }).catch(() => {});
  return NextResponse.json({ ok: true });
}
