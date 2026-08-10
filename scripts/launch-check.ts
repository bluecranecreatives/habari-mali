/**
 * Soft-launch readiness check (no secrets printed).
 * Run: npm run launch:check
 */
import { allowBillingStub, hasRequiredProdSecrets, isProduction, storageMode } from "../lib/env/runtime";

type Row = { ok: boolean; required: boolean; name: string; detail: string };

const rows: Row[] = [];

function check(name: string, ok: boolean, detail: string, required = true) {
  rows.push({ ok, required, name, detail });
}

const db = process.env.DATABASE_URL || "";
check(
  "DATABASE_URL",
  Boolean(db),
  db.startsWith("postgresql")
    ? "Postgres URL set"
    : db.startsWith("file:")
      ? "SQLite (local OK — use Postgres on Vercel)"
      : db
        ? "Set"
        : "Missing",
);
check(
  "NEXTAUTH_SECRET",
  Boolean(process.env.NEXTAUTH_SECRET) &&
    process.env.NEXTAUTH_SECRET !== "change-me-to-a-long-random-string",
  process.env.NEXTAUTH_SECRET ? "Set" : "Missing — run npm run secrets:generate",
);
check(
  "CRON_SECRET",
  Boolean(process.env.CRON_SECRET) && process.env.CRON_SECRET !== "change-me-cron-secret",
  process.env.CRON_SECRET ? "Set" : "Missing",
);
check(
  "NEXT_PUBLIC_SITE_URL",
  Boolean(process.env.NEXT_PUBLIC_SITE_URL),
  process.env.NEXT_PUBLIC_SITE_URL || "Missing (use Vercel URL until domain is ready)",
);
check("NEXTAUTH_URL", Boolean(process.env.NEXTAUTH_URL), process.env.NEXTAUTH_URL || "Missing");
check("Secrets bundle", hasRequiredProdSecrets(), hasRequiredProdSecrets() ? "OK" : "Fix required secrets");
check(
  "Billing stub safe",
  !isProduction() || !allowBillingStub(),
  allowBillingStub() ? "Stub free Plus is ON (dev ok)" : "Stub blocked (prod-safe)",
);

check(
  "AI",
  Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY),
  process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY
    ? "Key present"
    : "Optional — add under Admin → Integrations for live AI",
  false,
);
check(
  "Email (Resend)",
  Boolean(process.env.RESEND_API_KEY),
  process.env.RESEND_API_KEY
    ? "Configured (verify EMAIL_FROM after DNS)"
    : "Optional — after domain, add RESEND_API_KEY",
  false,
);
check(
  "Storage",
  storageMode() === "s3" || !isProduction(),
  storageMode() === "s3" ? "S3/R2 ready" : "Local OK for now — set S3/R2 on Vercel",
  false,
);
check(
  "Stripe",
  Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID_PLUS),
  process.env.STRIPE_SECRET_KEY ? "Keys present" : "Your side — Plus waits until Stripe is wired",
  false,
);

const failedRequired = rows.filter((r) => r.required && !r.ok);
const warnings = rows.filter((r) => !r.required && !r.ok);

for (const r of rows) {
  const mark = r.ok ? "✓" : r.required ? "✗" : "○";
  console.log(`${mark} ${r.name}: ${r.detail}`);
}
console.log("");
if (failedRequired.length) {
  console.log(`${failedRequired.length} required item(s) need attention.`);
  process.exitCode = 1;
} else {
  console.log(
    `App-side required checks passed.${warnings.length ? ` ${warnings.length} optional (AI/email/storage/Stripe).` : ""}`,
  );
  console.log("Your side remains: domain DNS + Stripe (+ Resend verify after DNS).");
}
