/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Seed the brand's serialized fiction from content/fiction.json.
 * Replaces all previous fiction (articles + series) so rewrites land cleanly.
 * Run from a site root: node scripts/seed-fiction.cjs
 */
const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const src = process.env.FICTION_JSON
  ? path.resolve(process.env.FICTION_JSON)
  : path.join(process.cwd(), "content/fiction.json");
const data = JSON.parse(fs.readFileSync(src, "utf8"));
const BRAND = data.brand;

function slugify(input) {
  return String(input)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function readingTime(html) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 200));
}

const images = (slug, n) => `/brand/fiction/${BRAND}-${slug}-${n}.png`;

async function main() {
  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst());
  if (!author) throw new Error("No author — seed core content first");

  const blog = await prisma.category.upsert({
    where: { slug: "blog" },
    update: {},
    create: {
      name: "Blog",
      slug: "blog",
      description: "Explainers and serialized fiction",
      isHealthcare: false,
      allowAutoPublish: false,
      requireHumanApproval: true,
      sortOrder: 12,
    },
  });

  const removed = await prisma.article.deleteMany({ where: { isFiction: true } });
  await prisma.series.deleteMany({ where: { isFiction: true } });

  let episodes = 0;
  for (const [si, s] of data.series.entries()) {
    const series = await prisma.series.create({
      data: {
        slug: s.slug,
        title: s.title,
        description: `${s.tagline} — ${s.description}`,
        coverImageUrl: images(s.slug, "cover"),
        isFiction: true,
        status: "ONGOING",
        sortOrder: si,
      },
    });

    const total = s.episodes.length;
    for (let i = 0; i < total; i += 1) {
      const e = s.episodes[i];
      const epNum = i + 1;
      const slug = slugify(`${s.slug}-ep${epNum}-${e.headline}`).slice(0, 80);
      const banner = `<aside class="fiction-banner"><strong>Fiction.</strong> Invented story for entertainment — not news, not investment or financial advice. Ep ${epNum} of ${total}.</aside>`;
      const hook = `<p class="fiction-hook"><strong>Cold open.</strong> ${e.dek}</p>`;
      const body = `${banner}\n${hook}\n${e.body.map((p) => `<p>${p}</p>`).join("\n")}\n<p class="cliffhanger"><strong>Don’t stop here.</strong> ${e.cliffhanger}</p>`;

      await prisma.article.create({
        data: {
          title: e.headline,
          slug,
          subtitle: `Ep ${epNum}/${total} · ${s.title} — ${e.dek}`,
          body,
          excerpt: e.dek,
          featuredImageUrl: images(s.slug, `ep${epNum}`),
          featuredImageAlt: `${s.title} — episode ${epNum} cover art (fiction)`,
          ogImageUrl: images(s.slug, `ep${epNum}`),
          authorId: author.id,
          categoryId: blog.id,
          editorialStatus: "PUBLISHED",
          contentType: "FICTION",
          isFiction: true,
          seriesId: series.id,
          episodeNumber: epNum,
          cliffhanger: e.cliffhanger.replace(/<[^>]+>/g, ""),
          publishedAt: new Date(Date.now() - (total - i) * 6 * 36e5),
          readingTimeMinutes: readingTime(body),
          medicalDisclaimerRequired: false,
          claimRisk: "NONE",
          factCheckStatus: "NOT_REQUIRED",
          audienceScope: "GLOBAL",
          localeLabel: `Ep ${epNum}/${total}`,
          seoTitle: `${e.headline} · ${s.title}`,
          seoDescription: e.dek,
          searchText: `${e.headline} ${e.dek} ${s.title} fiction serial`.toLowerCase(),
        },
      });
      episodes += 1;
    }
  }

  console.log(
    JSON.stringify({ brand: BRAND, series: data.series.length, episodes, removedOld: removed.count }),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());