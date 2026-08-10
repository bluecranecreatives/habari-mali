import { randomBytes } from "crypto";

function secret(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

const out = {
  NEXTAUTH_SECRET: secret(48),
  CRON_SECRET: secret(32),
  INTEGRATION_SECRETS_KEY: secret(32),
};

console.log("# Paste into .env / Vercel — generated", new Date().toISOString());
for (const [k, v] of Object.entries(out)) {
  console.log(`${k}="${v}"`);
}
