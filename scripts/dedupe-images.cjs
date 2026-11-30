/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Cap reuse of any one real photo at two articles. Extra articles that share
 * a photo (beyond syndicated copies of the same story cluster) fall back to
 * their own headline card. Run: node scripts/dedupe-images.cjs [--dry]
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const DRY = process.argv.includes("--dry");
const CAP = 2;

function clean(s) {
  return String(s || "").replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    "",
  );
}

function ident(u) {
  if (!u) return "";
  try {
    const x = new URL(u);
    return `${x.hostname}${x.pathname}`.toLowerCase();
  } catch {
    return String(u).toLowerCase();
  }
}

function cardUrl(title, cat) {
  return `/api/card?t=${encodeURIComponent(clean(clean(title).slice(0, 110)))}&c=${encodeURIComponent(cat || "news")}&v=${process.env.CARD_V || "3"}`;
}

async function main() {
  const articles = await prisma.article.findMany({
    where: { editorialStatus: "PUBLISHED", isFiction: false },
    select: {
      id: true,
      title: true,
      featuredImageUrl: true,
      storyClusterId: true,
      category: { select: { slug: true, name: true } },
    },
    orderBy: { publishedAt: "desc" },
  });

  const groups = new Map();
  for (const a of articles) {
    const u = (a.featuredImageUrl || "").trim();
    if (!u || u.startsWith("/api/card")) continue;
    const k = ident(u);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(a);
  }

  const updates = [];
  for (const [, list] of groups) {
    if (list.length <= CAP) continue;
    const keptClusters = new Set();
    let kept = 0;
    for (const a of list) {
      const cluster = a.storyClusterId || null;
      const sameStory = cluster && keptClusters.has(cluster);
      if (kept < CAP || sameStory) {
        kept += 1;
        if (cluster) keptClusters.add(cluster);
        continue;
      }
      updates.push({
        id: a.id,
        url: clean(cardUrl(a.title, a.category?.slug)),
        alt: clean(`${a.title.slice(0, 92)} — ${a.category?.name || "News"}`),
      });
    }
  }

  if (!DRY) {
    const BATCH = 80;
    for (let i = 0; i < updates.length; i += BATCH) {
      await Promise.all(
        updates.slice(i, i + BATCH).map((u) =>
          prisma.article.update({
            where: { id: u.id },
            data: { featuredImageUrl: u.url, ogImageUrl: u.url, featuredImageAlt: u.alt },
          }),
        ),
      );
    }
  }

  const worst = [...groups.values()].reduce((m, l) => Math.max(m, l.length), 0);
  console.log(JSON.stringify({ photosWithReuse: groups.size, worstGroup: worst, recarded: updates.length, dryRun: DRY }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());