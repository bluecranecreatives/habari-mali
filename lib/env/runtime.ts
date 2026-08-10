/** Runtime environment helpers — no secrets logged. */

export function isProduction() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}

export function isVercel() {
  return Boolean(process.env.VERCEL);
}

/** Free Plus activation without Stripe — blocked in production unless explicitly allowed. */
export function allowBillingStub() {
  if (process.env.ALLOW_BILLING_STUB === "true") return true;
  if (process.env.ALLOW_BILLING_STUB === "false") return false;
  return !isProduction();
}

export function hasRequiredProdSecrets() {
  return Boolean(
    process.env.NEXTAUTH_SECRET &&
      process.env.NEXTAUTH_SECRET !== "change-me-to-a-long-random-string" &&
      process.env.CRON_SECRET &&
      process.env.CRON_SECRET !== "change-me-cron-secret" &&
      process.env.DATABASE_URL,
  );
}

export function storageMode(): "s3" | "local" {
  if (
    process.env.STORAGE_PROVIDER === "s3" &&
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY
  ) {
    return "s3";
  }
  return "local";
}
