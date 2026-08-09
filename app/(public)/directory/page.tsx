import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata = { title: "Healthcare directory" };

export default async function DirectoryPage() {
  const listings = await prisma.directoryListing.findMany({
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
  });

  return (
    <div className="container-site py-10">
      <h1 className="font-[family-name:var(--font-display)] text-5xl">Healthcare directory</h1>
      <p className="mt-3 text-muted max-w-2xl">
        Verified organizations and providers. Reviews and paid featured placements are architected
        for later phases.
      </p>
      <div className="mt-10 grid md:grid-cols-2 gap-6">
        {listings.map((l) => (
          <Link
            key={l.id}
            href={`/directory/${l.slug}`}
            className="border border-line p-5 hover:border-teal transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="eyebrow">{l.type}</span>
              {l.isVerified && (
                <span className="text-[0.65rem] uppercase tracking-wider text-teal-deep">Verified</span>
              )}
              {l.isFeatured && (
                <span className="text-[0.65rem] uppercase tracking-wider text-accent">Featured</span>
              )}
            </div>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl">{l.name}</h2>
            <p className="mt-2 text-sm text-muted">
              {[l.city, l.country].filter(Boolean).join(", ")}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
