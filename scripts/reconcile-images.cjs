/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Reconcile article imagery:
 *  - restore the real source photo when the source article has one,
 *  - replace obviously recycled stock with the least-used topical photo
 *    already present in this brand's own feed universe,
 *  - fill articles with no image.
 * Run from a site root: node scripts/reconcile-images.cjs [--dry]
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const DRY = process.argv.includes("--dry");

const GENERIC =
  /default|placeholder|logo|avatar|sprite|1x1|pixel|blank|spacer|favicon|icon[._-]|branding|checker|transparent/i;
const UNRELIABLE =
  /news\.google\.com|gstatic\.com\/images|encrypted-tbn|doubleclick|tracking|\/ads\/|scorecardresearch|facebook\.com\/tr|googlesyndication|twimg\.com\/emoji|wp-includes\/images|gravatar\.com/i;

function norm(raw) {
  if (!raw) return null;
  let u = String(raw).replace(/&amp;/gi, "&").trim();
  if (!u) return null;
  if (u.startsWith("//")) u = `https:${u}`;
  if (u.startsWith("http://")) u = `https://${u.slice(7)}`;
  if (!/^https:\/\//i.test(u)) return null;
  if (GENERIC.test(u) || UNRELIABLE.test(u)) return null;
  try {
    const x = new URL(u);
    if (!x.hostname || x.hostname.length < 3) return null;
    return x.toString();
  } catch {
    return null;
  }
}

function ident(u) {
  if (!u) return "";
  const m = u.match(/images\.unsplash\.com\/(photo-[a-z0-9-]+)/i);
  if (m) return m[1].toLowerCase();
  try {
    const x = new URL(u);
    return `${x.hostname}${x.pathname}`.toLowerCase();
  } catch {
    return String(u).toLowerCase();
  }
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Titles scraped from some feeds contain lone surrogates; Prisma's JSON
// serializer rejects them mid-batch.
function cleanText(s) {
  return String(s || "").replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    "",
  );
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
      storyClusterId: true,
    },
    orderBy: { publishedAt: "desc" },
  });

  // Universe = every usable image this brand has already published or ingested.
  const universe = new Map();
  const addUniverse = (url, cat) => {
    const clean = norm(url);
    if (!clean) return null;
    const id = ident(clean);
    if (!id) return null;
    let e = universe.get(id);
    if (!e) {
      e = { url: clean, id, uses: 0, cats: new Set(), clusters: new Set() };
      universe.set(id, e);
    }
    if (cat) e.cats.add(cat);
    return e;
  };

  for (const a of articles) {
    const cat = a.category?.slug;
    const own = addUniverse(a.sourceArticle?.imageUrl, cat);
    if (own && a.storyClusterId) own.clusters.add(a.storyClusterId);
    addUniverse(a.featuredImageUrl, cat);
  }

  const byCat = new Map();
  for (const e of universe.values()) {
    for (const c of e.cats) {
      if (!byCat.has(c)) byCat.set(c, []);
      byCat.get(c).push(e);
    }
  }
  for (const list of byCat.values()) list.sort((x, y) => hash(x.id) - hash(y.id));

  // How often each identity is currently on the site. Unique images are kept —
  // they are usually the real source photo and re-assigning them would churn.
  const currentCount = new Map();
  for (const a of articles) {
    const c = norm(a.featuredImageUrl);
    if (!c) continue;
    const id = ident(c);
    currentCount.set(id, (currentCount.get(id) || 0) + 1);
  }

  const recent = [];
  const recentSet = new Set();
  const remember = (id) => {
    recent.push(id);
    recentSet.add(id);
    if (recent.length > 80) recentSet.delete(recent.shift());
  };

  const chosen = new Map(); // id -> {url, usage}
  const updates = [];
  let restored = 0;
  let filled = 0;
  let replaced = 0;
  let kept = 0;

  for (const a of articles) {
    const cat = a.category?.slug || "";
    const currentUrl = norm(a.featuredImageUrl);
    const currentId = currentUrl ? ident(currentUrl) : "";
    const ownUrl = norm(a.sourceArticle?.imageUrl);
    const ownId = ownUrl ? ident(ownUrl) : "";
    let picked = null;

    const currentUnique = currentUrl && (currentCount.get(currentId) || 0) === 1;
    const currentIsSource = currentUrl && ownId && currentId === ownId;
    const currentEntry = currentUrl ? universe.get(currentId) : null;
    const sourceUnused = currentIsSource && currentEntry && currentEntry.uses === 0;
    if (currentUnique || sourceUnused) {
      if (currentEntry) {
        currentEntry.uses += 1;
        if (a.storyClusterId) currentEntry.clusters.add(a.storyClusterId);
        remember(currentId);
        kept += 1;
        continue;
      }
    }

    if (ownUrl) {
      const entry = universe.get(ownId);
      if (entry && entry.uses === 0) picked = { url: ownUrl, id: ownId, entry };
    }

    if (!picked) {
      const pool = byCat.get(cat) || [...universe.values()];
      let best = null;
      let bestScore = Infinity;
      for (const e of pool) {
        if (recentSet.has(e.id)) continue;
        const score = e.uses * 100000 + (hash(`${e.id}:${a.id}`) % 100000);
        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
      if (!best) {
        for (const e of universe.values()) {
          if (recentSet.has(e.id)) continue;
          const score = e.uses * 100000 + (hash(`${e.id}:${a.id}`) % 100000);
          if (score < bestScore) {
            bestScore = score;
            best = e;
          }
        }
      }
      if (!best && ownUrl) best = universe.get(ownId) || null;
      if (best) picked = { url: best.url, id: best.id, entry: best };
    }

    if (!picked) continue; // no imagery exists at all for this brand

    picked.entry.uses += 1;
    if (a.storyClusterId) picked.entry.clusters.add(a.storyClusterId);
    remember(picked.id);

    const current = norm(a.featuredImageUrl);
    const changed = current !== picked.url || norm(a.ogImageUrl) !== picked.url;
    if (changed) {
      if (!current) filled += 1;
      else if (ownUrl && ident(current) !== ownId) restored += 1;
      else replaced += 1;
      updates.push({
        id: a.id,
        url: cleanText(picked.url),
        alt: cleanText(`${a.title.slice(0, 92)} — ${a.category?.name || "News"}`),
      });
    }
  }

  if (!DRY) {
    const BATCH = 80;
    for (let i = 0; i < updates.length; i += BATCH) {
      const slice = updates.slice(i, i + BATCH);
      await Promise.all(
        slice.map((u) =>
          prisma.article.update({
            where: { id: u.id },
            data: { featuredImageUrl: u.url, ogImageUrl: u.url, featuredImageAlt: u.alt },
          }),
        ),
      );
    }
  }

  const uses = [...universe.values()].map((e) => e.uses).filter((n) => n > 0);
  const maxUse = uses.length ? Math.max(...uses) : 0;
  const reused = uses.filter((n) => n > 1).length;
  console.log(
    JSON.stringify(
      {
        scanned: articles.length,
        uniquePool: universe.size,
        restoredSource: restored,
        filledMissing: filled,
        replacedRecycled: replaced,
        keptUnique: kept,
        imagesUsed: uses.length,
        imagesUsedTwiceOrMore: reused,
        maxUsesPerImage: maxUse,
        dryRun: DRY,
      },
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