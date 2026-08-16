import Link from "next/link";
import { ArticleCard } from "@/components/editorial/article-card";
import { AnalyticsBeacon } from "@/components/analytics/beacon";
import { LocationPicker } from "@/components/geo/location-picker";
import { getReaderLocation } from "@/lib/geo/location";
import {
  findInternationalArticles,
  findLocalArticles,
  findPublishedArticles,
} from "@/lib/geo/query";

export const metadata = { title: "Latest news" };
export const revalidate = 60;

type Props = { searchParams: Promise<{ scope?: string }> };

export default async function NewsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const loc = await getReaderLocation();
  const scope = sp.scope || "all";

  const [all, local, international] = await Promise.all([
    findPublishedArticles({ take: 40, preferLocal: true, location: loc }),
    findLocalArticles(20, loc),
    findInternationalArticles(40, loc),
  ]);

  const articles =
    scope === "local" ? local : scope === "international" ? international : all;

  return (
    <div className="container-site py-10">
      <AnalyticsBeacon path="/news" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-5xl">Latest news</h1>
          <p className="mt-3 text-muted max-w-2xl">
            For you mixes local stories for your detected location with international property,
            investment, and business coverage. Switch tabs or change location anytime.
          </p>
        </div>
        <LocationPicker currentLabel={loc.label} />
      </div>

      <div className="mt-6 flex flex-wrap gap-2 text-xs uppercase tracking-wider">
        {[
          { id: "all", label: "For you", href: "/news" },
          { id: "international", label: "International", href: "/news?scope=international" },
          {
            id: "local",
            label: loc.country ? `Local · ${loc.label}` : "Local",
            href: "/news?scope=local",
          },
        ].map((t) => (
          <Link
            key={t.id}
            href={t.href}
            className={`border px-3 py-1.5 ${
              scope === t.id ? "border-teal bg-teal/10 text-teal-deep" : "border-line"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="mt-10 grid md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
        {!articles.length && (
          <p className="text-sm text-muted md:col-span-3">
            No stories in this edition yet. Try International, or set another location.
          </p>
        )}
      </div>
    </div>
  );
}
