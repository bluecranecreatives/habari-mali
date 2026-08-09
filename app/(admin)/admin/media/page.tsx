import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export default async function AdminMediaPage() {
  await requirePermission("media.manage");
  const media = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Media</h1>
      <p className="text-sm text-muted mb-6">
        Upload pipeline uses local storage by default (`STORAGE_PROVIDER=local`). Configure S3 env
        vars for production object storage.
      </p>
      <div className="border border-line bg-paper p-6 text-sm text-muted">
        {media.length === 0
          ? "No uploaded assets yet. Featured images on seed articles use remote URLs."
          : null}
        <ul className="space-y-2">
          {media.map((m) => (
            <li key={m.id}>
              {m.filename} · {m.mimeType} · {m.sizeBytes} bytes
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
