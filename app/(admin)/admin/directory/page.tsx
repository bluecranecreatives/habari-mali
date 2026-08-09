import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export default async function AdminDirectoryPage() {
  await requirePermission("directory.manage");
  const listings = await prisma.directoryListing.findMany({ orderBy: { name: "asc" } });
  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-4xl mb-6">Directory</h1>
      <div className="border border-line bg-paper divide-y divide-line">
        {listings.map((l) => (
          <div key={l.id} className="p-4 flex justify-between text-sm">
            <div>
              <div className="font-medium">{l.name}</div>
              <div className="text-xs text-muted">
                {l.type} · {l.isVerified ? "verified" : "unverified"}
                {l.isFeatured ? " · featured" : ""}
              </div>
            </div>
            <Link href={`/directory/${l.slug}`} className="text-xs underline">
              View
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
