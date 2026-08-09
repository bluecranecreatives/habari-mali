import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

type Props = { params: Promise<{ slug: string }> };

export default async function DirectoryDetailPage({ params }: Props) {
  const { slug } = await params;
  const listing = await prisma.directoryListing.findUnique({
    where: { slug },
    include: { verifications: true },
  });
  if (!listing) notFound();
  const services = JSON.parse(listing.servicesJson || "[]") as string[];

  return (
    <div className="container-site py-10 max-w-3xl">
      <div className="eyebrow flex gap-2">
        <span>{listing.type}</span>
        {listing.isVerified && <span className="text-teal-deep">Verified</span>}
      </div>
      <h1 className="font-[family-name:var(--font-display)] text-5xl mt-2">{listing.name}</h1>
      {listing.description && <p className="mt-4 text-muted leading-relaxed">{listing.description}</p>}
      <dl className="mt-8 space-y-2 text-sm">
        {(listing.city || listing.country) && (
          <div><dt className="inline text-muted">Location: </dt><dd className="inline">{[listing.address, listing.city, listing.region, listing.country].filter(Boolean).join(", ")}</dd></div>
        )}
        {listing.websiteUrl && (
          <div><dt className="inline text-muted">Website: </dt><dd className="inline"><a className="text-teal-deep underline" href={listing.websiteUrl} rel="noopener noreferrer">{listing.websiteUrl}</a></dd></div>
        )}
        {listing.email && <div><dt className="inline text-muted">Email: </dt><dd className="inline">{listing.email}</dd></div>}
        {listing.phone && <div><dt className="inline text-muted">Phone: </dt><dd className="inline">{listing.phone}</dd></div>}
      </dl>
      {services.length > 0 && (
        <div className="mt-8">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Services</h2>
          <ul className="mt-3 list-disc pl-5 text-sm space-y-1">
            {services.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
