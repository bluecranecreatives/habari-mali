import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALGO = "aes-256-gcm";

function keyFromSecret() {
  const secret =
    process.env.INTEGRATION_SECRETS_KEY ||
    process.env.NEXTAUTH_SECRET ||
    "habarimali-dev-only-change-me";
  return createHash("sha256").update(secret).digest();
}

/** Encrypt a secrets object for DB storage. Format: enc:v1:<iv>:<tag>:<ciphertext> */
export function sealSecrets(secrets: Record<string, string>): string {
  const payload = JSON.stringify(secrets);
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, keyFromSecret(), iv);
  const enc = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function openSecrets(raw: string): Record<string, string> {
  if (!raw) return {};
  if (!raw.startsWith("enc:v1:")) {
    try {
      const parsed = JSON.parse(raw) as Record<string, string>;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  const parts = raw.split(":");
  // enc:v1:iv:tag:cipher
  if (parts.length < 5) return {};
  const iv = Buffer.from(parts[2], "base64url");
  const tag = Buffer.from(parts[3], "base64url");
  const data = Buffer.from(parts.slice(4).join(":"), "base64url");
  try {
    const decipher = createDecipheriv(ALGO, keyFromSecret(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    return JSON.parse(dec) as Record<string, string>;
  } catch {
    return {};
  }
}

export function secretsLooksEncrypted(raw: string) {
  return raw.startsWith("enc:v1:");
}
