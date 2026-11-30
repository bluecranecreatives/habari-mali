import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ArticleCard } from "@/components/editorial/article-card";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const author = await prisma.author.findUnique({ where: { slug } });
  return {
    title: author?.name || "Author",
    description: author?.bio || undefined,
  };
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  const author = await prisma.author.findUnique({ where: { slug } });
  if (!author) notFound();
  const articles = await prisma.article.findMany({
    where: { authorId: author.id, editorialStatus: "PUBLISHED" },
    include: { category: true, author: true },
    orderBy: { publishedAt: "desc" },
  });

  if (!articles.length) notFound();

  return (
    <div className="container-site py-10">
      <div className="eyebrow">Author</div>
      <h1 className="font-[family-name:var(--font-display)] text-5xl mt-2">{author.name}</h1>
      {author.credentials && <p className="mt-2 text-teal-deep text-sm">{author.credentials}</p>}
      {author.bio && <p className="mt-4 max-w-2xl text-muted leading-relaxed">{author.bio}</p>}
      <div className="mt-10 grid md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </div>
  );
}
