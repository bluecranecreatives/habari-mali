import Link from "next/link";

export function ContinueOnSite({
  articles,
}: {
  articles: {
    id: string;
    title: string;
    slug: string;
    subtitle?: string | null;
    category?: { name: string } | null;
  }[];
}) {
  if (!articles.length) return null;

  return (
    <aside className="mt-10 border-t border-line pt-8">
      <h2 className="font-[family-name:var(--font-display)] text-2xl">Related</h2>
      <ul className="mt-4 space-y-3">
        {articles.map((a) => (
          <li key={a.id} className="border-b border-line pb-3 last:border-0">
            <div className="text-[0.65rem] uppercase tracking-wider text-muted">
              {a.category?.name}
            </div>
            <Link
              href={`/article/${a.slug}`}
              className="font-[family-name:var(--font-display)] text-lg hover:text-teal-deep"
            >
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
