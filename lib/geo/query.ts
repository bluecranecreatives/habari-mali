import { prisma } from "@/lib/db";
import {
  getReaderLocation,
  isLocalMatch,
  type ReaderLocation,
} from "@/lib/geo/location";

type ArticleListInclude = {
  author: true;
  category: true;
};

const listInclude = { author: true, category: true } satisfies ArticleListInclude;

/**
 * Visibility: always show GLOBAL + INTERNATIONAL.
 * Also show REGIONAL/NATIONAL/LOCAL that match the reader.
 * Untargeted empty country/region arrays on restricted scopes fall back to GLOBAL behavior.
 */
export function geoVisibilityWhere(loc: ReaderLocation) {
  const country = loc.country;
  const region = loc.region;

  const matchClauses: Record<string, unknown>[] = [
    { audienceScope: { in: ["GLOBAL", "INTERNATIONAL"] } },
  ];

  if (country) {
    // SQLite-friendly: contains on JSON string `"KE"`
    matchClauses.push({
      AND: [
        { audienceScope: { in: ["NATIONAL", "LOCAL", "REGIONAL"] } },
        { targetCountriesJson: { contains: `"${country}"` } },
      ],
    });
  }
  if (region) {
    matchClauses.push({
      AND: [
        { audienceScope: { in: ["REGIONAL", "NATIONAL", "LOCAL"] } },
        { targetRegionsJson: { contains: `"${region}"` } },
      ],
    });
  }

  // Restricted scopes with no targets yet → treat as globally visible so drafts don't vanish
  matchClauses.push({
    AND: [
      { audienceScope: { in: ["REGIONAL", "NATIONAL", "LOCAL"] } },
      { targetCountriesJson: "[]" },
      { targetRegionsJson: "[]" },
    ],
  });

  return { OR: matchClauses };
}

/** ~55% regional / 45% international, starting with a local story when one exists. */
export function mixRegionalAndInternational<T extends { id: string }>(
  local: T[],
  international: T[],
  take: number,
): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  const push = (item: T | undefined) => {
    if (!item || seen.has(item.id) || out.length >= take) return;
    seen.add(item.id);
    out.push(item);
  };

  let i = 0;
  let j = 0;
  const pattern = ["L", "L", "I", "L", "I"] as const;
  let p = 0;
  while (out.length < take && (i < local.length || j < international.length)) {
    const slot = pattern[p % pattern.length];
    p += 1;
    if (slot === "L") {
      if (i < local.length) push(local[i++]);
      else push(international[j++]);
    } else if (j < international.length) {
      push(international[j++]);
    } else {
      push(local[i++]);
    }
  }
  return out;
}

export async function findPublishedArticles(opts: {
  where?: Record<string, unknown>;
  take?: number;
  preferLocal?: boolean;
  location?: ReaderLocation;
}) {
  const loc = opts.location || (await getReaderLocation());
  const take = opts.take ?? 12;
  const extraWhere = opts.where || {};
  const visible = {
    editorialStatus: "PUBLISHED" as const,
    AND: [geoVisibilityWhere(loc), extraWhere],
  };

  if (!opts.preferLocal) {
    return prisma.article.findMany({
      where: visible,
      include: listInclude,
      orderBy: { publishedAt: "desc" },
      take,
    });
  }

  const bucketTake = Math.max(take * 2, 16);
  const [regionalRows, internationalRows] = await Promise.all([
    prisma.article.findMany({
      where: {
        ...visible,
        audienceScope: { in: ["LOCAL", "NATIONAL", "REGIONAL"] },
      },
      include: listInclude,
      orderBy: { publishedAt: "desc" },
      take: bucketTake,
    }),
    prisma.article.findMany({
      where: {
        ...visible,
        audienceScope: { in: ["GLOBAL", "INTERNATIONAL"] },
      },
      include: listInclude,
      orderBy: { publishedAt: "desc" },
      take: bucketTake,
    }),
  ]);

  const local = regionalRows.filter((a) => isLocalMatch(a, loc));
  const restMap = new Map<string, (typeof regionalRows)[number]>();
  for (const a of regionalRows) {
    if (!isLocalMatch(a, loc)) restMap.set(a.id, a);
  }
  for (const a of internationalRows) restMap.set(a.id, a);

  if (!loc.country && !loc.region) {
    return [...internationalRows, ...regionalRows]
      .filter((a, idx, arr) => arr.findIndex((x) => x.id === a.id) === idx)
      .slice(0, take);
  }

  return mixRegionalAndInternational(local, [...restMap.values()], take);
}

export async function findLocalArticles(take = 6, location?: ReaderLocation) {
  const loc = location || (await getReaderLocation());
  if (!loc.country && !loc.region) return [];
  const rows = await prisma.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      AND: [
        geoVisibilityWhere(loc),
        { audienceScope: { in: ["LOCAL", "NATIONAL", "REGIONAL"] } },
      ],
    },
    include: listInclude,
    orderBy: { publishedAt: "desc" },
    take: take * 3,
  });
  return rows.filter((a) => isLocalMatch(a, loc)).slice(0, take);
}

export async function findInternationalArticles(take = 8, location?: ReaderLocation) {
  const loc = location || (await getReaderLocation());
  return findPublishedArticles({
    take,
    location: loc,
    where: {
      audienceScope: { in: ["GLOBAL", "INTERNATIONAL"] },
    },
  });
}
