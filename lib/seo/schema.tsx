import { siteUrl } from "@/lib/utils";

const absoluteImage = (url?: string | null) =>
  url ? (/^https?:\/\//i.test(url) ? url : siteUrl(url)) : undefined;

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: "Habari Mali",
    url: siteUrl("/"),
    logo: siteUrl("/logo.svg"),
    sameAs: [],
    description:
      "Property, investment and business news for Kenya, East Africa, and global markets.",
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Habari Mali",
    url: siteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl("/search")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function articleSchema(article: {
  title: string;
  subtitle?: string | null;
  slug: string;
  body: string;
  publishedAt?: Date | null;
  updatedAt: Date;
  seoDescription?: string | null;
  featuredImageUrl?: string | null;
  author: { name: string; slug: string };
  category: { name: string };
  tags?: { tag: { name: string } }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.seoDescription || article.subtitle || undefined,
    image: absoluteImage(article.featuredImageUrl) ? [absoluteImage(article.featuredImageUrl)!] : undefined,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: article.author.name,
      url: siteUrl(`/author/${article.author.slug}`),
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      name: "Habari Mali",
      logo: { "@type": "ImageObject", url: siteUrl("/logo.svg") },
    },
    mainEntityOfPage: siteUrl(`/article/${article.slug}`),
    articleSection: article.category.name,
    inLanguage: "en",
    keywords: article.tags?.length ? article.tags.map((t) => t.tag.name).join(", ") : undefined,
    wordCount: article.body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
    isPartOf: { "@type": "WebSite", url: siteUrl("/") },
    isAccessibleForFree: true,
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
