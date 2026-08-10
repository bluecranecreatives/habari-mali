import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { uploadMediaAsset } from "@/app/(admin)/admin/actions";

export default async function AdminMediaPage() {
  await requirePermission("media.manage");
  const media = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl mb-2">Media</h1>
        <p className="text-sm text-muted">
          Uploads save to local <code>public/uploads/media</code> by default. Set{" "}
          <code>STORAGE_PROVIDER=s3</code> plus bucket credentials for production object storage.
        </p>
      </div>

      <form
        action={uploadMediaAsset}
        encType="multipart/form-data"
        className="border border-line bg-paper p-5 space-y-3 max-w-xl"
      >
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Upload</h2>
        <label className="block text-sm">
          File
          <input name="file" type="file" required accept="image/*,video/*,.pdf" className="mt-1 block w-full text-sm" />
        </label>
        <label className="block text-sm">
          Alt text
          <input name="altText" className="mt-1 w-full border border-line px-3 py-2" />
        </label>
        <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
          Upload
        </button>
      </form>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">Library</h2>
        <div className="border border-line bg-paper divide-y divide-line">
          {media.map((m) => (
            <div key={m.id} className="p-4 flex flex-wrap gap-4 items-center">
              {m.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.altText || ""} className="h-16 w-24 object-cover" />
              ) : (
                <div className="h-16 w-24 border border-line flex items-center justify-center text-xs text-muted">
                  file
                </div>
              )}
              <div className="text-sm">
                <div className="font-medium">{m.filename}</div>
                <div className="text-xs text-muted">
                  {m.mimeType} · {(m.sizeBytes / 1024).toFixed(1)} KB
                </div>
                <a href={m.url} className="text-xs text-teal-deep underline" target="_blank" rel="noreferrer">
                  {m.url}
                </a>
              </div>
            </div>
          ))}
          {!media.length && (
            <p className="p-6 text-sm text-muted">No uploaded assets yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
