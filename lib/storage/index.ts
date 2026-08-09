export interface StorageProvider {
  upload(file: {
    filename: string;
    mimeType: string;
    bytes: Buffer;
  }): Promise<{ url: string }>;
}

class LocalStorageProvider implements StorageProvider {
  async upload(file: { filename: string; mimeType: string; bytes: Buffer }) {
    // Production should write under public/uploads with virus scanning & auth.
    const safe = file.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return { url: `/uploads/${Date.now()}-${safe}` };
  }
}

class S3StorageProvider implements StorageProvider {
  async upload(file: { filename: string; mimeType: string; bytes: Buffer }) {
    void file;
    throw new Error(
      "S3 storage not configured. Set S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION.",
    );
  }
}

export function getStorageProvider(): StorageProvider {
  if (process.env.STORAGE_PROVIDER === "s3" && process.env.S3_BUCKET) {
    return new S3StorageProvider();
  }
  return new LocalStorageProvider();
}
