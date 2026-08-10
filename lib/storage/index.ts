import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { isProduction, storageMode } from "@/lib/env/runtime";

export interface StorageProvider {
  upload(file: {
    filename: string;
    mimeType: string;
    bytes: Buffer;
  }): Promise<{ url: string }>;
}

function safeName(filename: string) {
  const base = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  return `${Date.now()}-${randomBytes(4).toString("hex")}-${base}`;
}

class LocalStorageProvider implements StorageProvider {
  async upload(file: { filename: string; mimeType: string; bytes: Buffer }) {
    if (isProduction() && process.env.ALLOW_LOCAL_STORAGE !== "true") {
      throw new Error(
        "Local disk uploads are disabled in production. Set STORAGE_PROVIDER=s3 (or R2 via S3_ENDPOINT).",
      );
    }
    const name = safeName(file.filename);
    const dir = path.join(process.cwd(), "public", "uploads", "media");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), file.bytes);
    return { url: `/uploads/media/${name}` };
  }
}

class S3StorageProvider implements StorageProvider {
  constructor(
    private bucket: string,
    private region: string,
    private accessKeyId: string,
    private secretAccessKey: string,
    private endpoint?: string,
    private publicBaseUrl?: string,
  ) {}

  async upload(file: { filename: string; mimeType: string; bytes: Buffer }) {
    const key = `media/${safeName(file.filename)}`;
    try {
      const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
      const client = new S3Client({
        region: this.region,
        credentials: {
          accessKeyId: this.accessKeyId,
          secretAccessKey: this.secretAccessKey,
        },
        ...(this.endpoint
          ? { endpoint: this.endpoint, forcePathStyle: true }
          : {}),
      });
      await client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.bytes,
          ContentType: file.mimeType,
        }),
      );
      if (this.publicBaseUrl) {
        return { url: `${this.publicBaseUrl.replace(/\/$/, "")}/${key}` };
      }
      if (this.endpoint) {
        return { url: `${this.endpoint.replace(/\/$/, "")}/${this.bucket}/${key}` };
      }
      return { url: `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}` };
    } catch (e) {
      if (e instanceof Error && /Cannot find module|MODULE_NOT_FOUND/i.test(e.message)) {
        throw new Error(
          "S3 storage requires @aws-sdk/client-s3. Run: npm install @aws-sdk/client-s3",
        );
      }
      throw e;
    }
  }
}

export function getStorageProvider(): StorageProvider {
  if (storageMode() === "s3") {
    return new S3StorageProvider(
      process.env.S3_BUCKET!,
      process.env.S3_REGION || "us-east-1",
      process.env.S3_ACCESS_KEY_ID!,
      process.env.S3_SECRET_ACCESS_KEY!,
      process.env.S3_ENDPOINT || undefined,
      process.env.S3_PUBLIC_URL || undefined,
    );
  }
  return new LocalStorageProvider();
}

export { storageMode };
