import { timingSafeEqual } from "crypto";

/**
 * Authorize cron callers.
 * - Prefer `Authorization: Bearer $CRON_SECRET` (Vercel sets this when CRON_SECRET is configured).
 * - Also accept `?secret=` / `x-cron-secret` for external schedulers.
 * - Accept Vercel’s `x-vercel-cron: 1` only when CRON_SECRET is also presented (never alone).
 */
export function authorizeCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const presented: string[] = [];
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    presented.push(auth.slice(7).trim());
  }
  const headerSecret = req.headers.get("x-cron-secret");
  if (headerSecret) presented.push(headerSecret.trim());

  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("secret");
    if (q) presented.push(q);
  } catch {
    /* ignore */
  }

  return presented.some((value) => safeEqual(value, secret));
}

function safeEqual(a: string, b: string) {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}
