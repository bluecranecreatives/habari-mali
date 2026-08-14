import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export async function GET() {
  const articles = await prisma.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      publishedAt: { gte: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
    },
    include: { author: true },
    orderBy: { publishedAt: "desc" },
    take: 1000,
  });

  const urls = articles
    .map(
      (a) => `  <url>
    <loc>${siteUrl(`/article/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>Habari Mali</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${(a.publishedAt || a.createdAt).toISOString()}</news:publication_date>
      <news:title><![CDATA[${a.title}]]></news:title>
    </news:news>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
