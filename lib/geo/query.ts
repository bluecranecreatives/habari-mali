import { prisma } from "@/lib/db";
import {
  getReaderLocation,
  isLocalMatch,
  type ReaderLocation,
} from "@/lib/geo/location";
import { parseJsonStringArray } from "@/lib/geo/regions";

type ArticleListInclude = {
  author: true;
  category: true;
};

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

export async function findPublishedArticles(opts: {
  where?: Record<string, unknown>;
  take?: number;
  preferLocal?: boolean;
  location?: ReaderLocation;
}) {
  const loc = opts.location || (await getReaderLocation());
  const take = opts.take ?? 12;
  const rows = await prisma.article.findMany({
    where: {
      editorialStatus: "PUBLISHED",
      AND: [geoVisibilityWhere(loc), opts.where || {}],
    },
    include: { author: true, category: true } satisfies ArticleListInclude,
    orderBy: { publishedAt: "desc" },
    take: Math.max(take * 3, 24),
  });

  if (!opts.preferLocal) {
    return rows.slice(0, take);
  }

  const scored = rows.map((a) => {
    let score = 0;
    if (isLocalMatch(a, loc)) score += 100;
    else if (a.audienceScope === "INTERNATIONAL") score += 20;
    else if (a.audienceScope === "GLOBAL") score += 10;
    const countries = parseJsonStringArray(a.targetCountriesJson);
    if (loc.country && countries.includes(loc.country)) score += 40;
    const ts = a.publishedAt?.getTime() || 0;
    return { a, score, ts };
  });

  scored.sort((x, y) => y.score - x.score || y.ts - x.ts);
  return scored.slice(0, take).map((s) => s.a);
}

export async function findLocalArticles(take = 6, location?: ReaderLocation) {
  const loc = location || (await getReaderLocation());
  if (!loc.country && !loc.region) return [];
  const rows = await findPublishedArticles({
    take: take * 2,
    preferLocal: true,
    location: loc,
    where: {
      audienceScope: { in: ["LOCAL", "NATIONAL", "REGIONAL"] },
    },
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
