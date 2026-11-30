import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";

type Props = { params: Promise<{ slug: string }> };

export default async function TopicPage({ params }: Props) {
  const { slug } = await params;
  const tag = await prisma.tag.findUnique({ where: { slug } });
  if (!tag) notFound();
  const rows = await prisma.articleTag.findMany({
    where: { tagId: tag.id, article: { editorialStatus: "PUBLISHED" } },
    include: { article: { include: { author: true, category: true } } },
    take: 40,
  });

  if (!rows.length) notFound();

  return (
    <div className="container-site py-10">
      <div className="eyebrow">Topic</div>
      <h1 className="font-[family-name:var(--font-display)] text-5xl mt-2">{tag.name}</h1>
      <div className="mt-10 grid md:grid-cols-3 gap-8">
        {rows.map(({ article }) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
