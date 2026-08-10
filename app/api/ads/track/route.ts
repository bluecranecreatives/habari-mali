import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { trackEvent } from "@/lib/analytics";

const schema = z.object({
  adId: z.string().min(1),
  type: z.enum(["impression", "click"]),
  path: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const ad = await prisma.advertisement.findUnique({ where: { id: body.adId } });
    if (!ad || !ad.isActive) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    if (body.type === "impression") {
      await prisma.advertisement.update({
        where: { id: ad.id },
        data: { impressions: { increment: 1 } },
      });
      await trackEvent({
        type: "ad_impression",
        path: body.path,
        meta: { adId: ad.id, placement: ad.placement },
      });
    } else {
      await prisma.advertisement.update({
        where: { id: ad.id },
        data: { clicks: { increment: 1 } },
      });
      await trackEvent({
        type: "ad_click",
        path: body.path,
        meta: { adId: ad.id, placement: ad.placement },
      });
    }

    return NextResponse.json({
      ok: true,
      redirect: body.type === "click" ? ad.targetUrl : undefined,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
