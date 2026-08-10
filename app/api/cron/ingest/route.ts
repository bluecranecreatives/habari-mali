import { NextResponse } from "next/server";
import { runIngestionPipeline } from "@/lib/news/ingestion";
import { authorizeCron } from "@/lib/security/cron-auth";

export async function POST(req: Request) {
  if (!authorizeCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runIngestionPipeline();
  return NextResponse.json({ ok: true, result });
}

export async function GET(req: Request) {
  return POST(req);
}
