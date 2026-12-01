import Link from "next/link";
import { prisma } from "@/lib/db";
import { FictionSeriesCard } from "@/components/engagement/fiction-cards";

export async function FictionShelf({ variant = "compact" }: { variant?: "compact" | "full" }) {
  const series = await prisma.series.findMany({
    where: {
      isFiction: true,
      articles: { some: { editorialStatus: "PUBLISHED", isFiction: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: variant === "compact" ? 3 : 12,
    include: {
      articles: {
        where: { editorialStatus: "PUBLISHED", isFiction: true },
        orderBy: { episodeNumber: "asc" },
        select: { slug: true, title: true, episodeNumber: true },
      },
    },
  });
  if (!series.length) return null;

  return (
    <section data-reveal>
      <div className="flex items-end justify-between border-b border-line pb-2 mb-6">
        <div>
          <div className="eyebrow text-accent">Fiction</div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl">The Serial Shelf</h2>
        </div>
        <Link href="/blog?shelf=fiction" className="text-xs uppercase tracking-wider text-teal-deep">
          All serials
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {series.map((s) => (
          <FictionSeriesCard
            key={s.id}
            title={s.title}
            description={s.description}
            coverImageUrl={s.coverImageUrl}
            episodeCount={s.articles.length}
            href={`/article/${s.articles[0].slug}`}
            tagline={`${s.articles.length}-part serial`}
          />
        ))}
      </div>
      {variant === "full" && (
        <div className="mt-10 grid md:grid-cols-2 gap-8">
          {series.map((s) => (
            <div key={s.id} className="border border-line p-5">
              <h3 className="font-[family-name:var(--font-display)] text-2xl">{s.title}</h3>
              {s.description ? (
                <p className="mt-2 text-sm text-muted leading-relaxed">{s.description}</p>
              ) : null}
              <ul className="mt-4 divide-y divide-line">
                {s.articles.map((ep) => (
                  <li key={ep.slug} className="py-2 text-sm">
                    <Link href={`/article/${ep.slug}`} className="hover:text-teal-deep">
                      <span className="text-muted mr-2">Ep {ep.episodeNumber}</span>
                      {ep.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
