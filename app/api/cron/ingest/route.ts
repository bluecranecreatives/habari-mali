import { NextResponse } from "next/server";
import { runIngestionPipeline } from "@/lib/news/ingestion";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runIngestionPipeline();
  return NextResponse.json({ ok: true, result });
}

export async function GET(req: Request) {
  return POST(req);
}
