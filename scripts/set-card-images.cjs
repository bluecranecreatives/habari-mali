/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Give every article an on-topic image:
 *  - its own source photo when the publisher supplied one,
 *  - otherwise an on-brand typographic card rendered from its headline.
 * Unique images already on an article are left alone. Run: node scripts/set-card-images.cjs [--dry]
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const DRY = process.argv.includes("--dry");

const BAD =
  /default|placeholder|logo|avatar|sprite|1x1|pixel|blank|spacer|favicon|icon[._-]|branding|checker|transparent|news\.google\.com|gstatic\.com\/images|encrypted-tbn|doubleclick|tracking|\/ads\/|scorecardresearch|wp-includes\/images|gravatar\.com/i;

function norm(raw) {
  if (!raw) return null;
  let u = String(raw).replace(/&amp;/gi, "&").trim();
  if (!u) return null;
  if (u.startsWith("//")) u = `https:${u}`;
  if (u.startsWith("http://")) u = `https://${u.slice(7)}`;
  if (!/^https:\/\//i.test(u)) return null;
  if (BAD.test(u)) return null;
  try {
    return new URL(u).toString();
  } catch {
    return null;
  }
}

function clean(s) {
  return String(s || "").replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    "",
  );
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
      ogImageUrl: true,
      category: { select: { slug: true, name: true } },
      sourceArticle: { select: { imageUrl: true } },
    },
  });

  const counts = new Map();
  for (const a of articles) {
    const c = (a.featuredImageUrl || "").trim();
    if (c) counts.set(c, (counts.get(c) || 0) + 1);
  }

  const updates = [];
  let viaSource = 0;
  let viaCard = 0;
  let kept = 0;

  for (const a of articles) {
    const own = norm(a.sourceArticle?.imageUrl);
    const current = (a.featuredImageUrl || "").trim();
    let desired;
    if (own) {
      desired = own;
      viaSource += 1;
    } else if (current && !current.startsWith("/api/card") && (counts.get(current) || 0) === 1) {
      kept += 1;
      continue;
    } else {
      desired = cardUrl(a.title, a.category?.slug);
      viaCard += 1;
    }
    if (desired === current && a.ogImageUrl === desired) continue;
    updates.push({
      id: a.id,
      url: clean(desired),
      alt: clean(`${a.title.slice(0, 92)} — ${a.category?.name || "News"}`),
    });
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

  console.log(
    JSON.stringify(
      { scanned: articles.length, viaSource, viaCard, keptUnique: kept, updated: updates.length, dryRun: DRY },
      null,
      1,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());