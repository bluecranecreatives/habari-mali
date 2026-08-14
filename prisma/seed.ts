import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_CATEGORIES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLES,
} from "../lib/constants";
import { readingTimeMinutes, slugify } from "../lib/utils";

const prisma = new PrismaClient();

async function main() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key },
    });
  }

  for (const name of ROLES) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: name },
      create: { name, description: name },
    });
    const permKeys = ROLE_PERMISSIONS[name] ?? [];
    for (const key of permKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  const password = process.env.ADMIN_PASSWORD || "admin123!";
  if (process.env.NODE_ENV === "production" && password === "admin123!") {
    throw new Error(
      "Refusing to seed production with default ADMIN_PASSWORD. Set ADMIN_PASSWORD to a strong value.",
    );
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const adminEmail = process.env.ADMIN_EMAIL || "admin@habarimali.news";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: process.env.ADMIN_PASSWORD ? { passwordHash } : {},
    create: {
      email: adminEmail,
      name: "Habari Mali Admin",
      passwordHash,
    },
  });
  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { name: "Super Admin" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superAdmin.id } },
    update: {},
    create: { userId: admin.id, roleId: superAdmin.id },
  });

  const editorAuthor = await prisma.author.upsert({
    where: { slug: "amina-wanjiku" },
    update: {},
    create: {
      name: "Amina Wanjiku",
      slug: "amina-wanjiku",
      bio: "Senior correspondent covering East African property markets, housing policy, and urban development.",
      credentials: "Former real-estate desk editor, Nairobi",
      isMedical: false,
    },
  });

  const marketsReviewer = await prisma.author.upsert({
    where: { slug: "david-kamau" },
    update: {},
    create: {
      name: "David Kamau",
      slug: "david-kamau",
      bio: "Markets reviewer specializing in listed equities, funds, and investment reporting standards.",
      credentials: "CFA, former sell-side analyst",
      isMedical: true,
    },
  });

  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        isHealthcare: cat.isHealthcare,
        allowAutoPublish: cat.allowAutoPublish,
        requireHumanApproval: cat.requireHumanApproval,
        sortOrder: cat.sortOrder,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: `${cat.name} coverage from Habari Mali`,
        isHealthcare: cat.isHealthcare,
        allowAutoPublish: cat.allowAutoPublish,
        requireHumanApproval: cat.requireHumanApproval,
        sortOrder: cat.sortOrder,
      },
    });
  }

  const property = await prisma.category.findUniqueOrThrow({ where: { slug: "property" } });
  const investment = await prisma.category.findUniqueOrThrow({ where: { slug: "investment" } });
  const markets = await prisma.category.findUniqueOrThrow({ where: { slug: "markets" } });
  const business = await prisma.category.findUniqueOrThrow({ where: { slug: "business" } });
  const construction = await prisma.category.findUniqueOrThrow({ where: { slug: "construction" } });
  const policy = await prisma.category.findUniqueOrThrow({ where: { slug: "policy" } });

  const sampleArticles = [
    {
      title: "Nairobi apartment yields tighten as Westlands rents reset",
      subtitle: "Landlords are holding asking prices while occupancy in satellite towns continues to climb.",
      categoryId: property.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&auto=format&fit=crop",
      alt: "Modern apartment buildings",
      body: `<p>Asking rents in inner Nairobi have stalled after several years of rapid growth, while satellite towns such as Syokimau and Ruiru are absorbing more tenants who will commute for space.</p>
<p>Agents say new supply in Westlands and Kilimani is giving tenants more bargaining power. Developers, meanwhile, are stretching completion timelines as construction finance stays expensive.</p>
<p>Habari Mali will continue tracking official housing data and developer filings as they are released. This briefing is news, not investment advice.</p>`,
    },
    {
      title: "East African funds chase logistics parks as trade corridors expand",
      subtitle: "Warehouse demand along the Northern Corridor is drawing regional and offshore capital.",
      categoryId: investment.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1200&auto=format&fit=crop",
      alt: "Logistics warehouse and shipping",
      body: `<p>Institutional investors are increasing allocations to industrial and logistics property as port throughput and inland freight volumes recover.</p>
<p>Fund managers interviewed for this briefing stressed that returns depend on lease quality, power reliability, and last-mile access—not headline occupancy alone.</p>
<p>This is original Habari Mali synthesis from public market commentary. It is not a recommendation to buy or sell any asset.</p>`,
    },
    {
      title: "NSE session: banks lead as investors wait on the rate path",
      subtitle: "Liquidity remains thin; traders are watching Treasury bill auctions and listed lender results.",
      categoryId: markets.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200&auto=format&fit=crop",
      alt: "Financial market charts",
      body: `<p>Banking counters led early turnover as investors priced in the next Central Bank of Kenya policy signal and upcoming earnings.</p>
<p>Analysts caution that a single session does not establish a trend. Habari Mali reports market moves for context; past performance is not a guide to future results.</p>`,
    },
    {
      title: "Kenyan developers slow launches as cement and credit costs bite",
      subtitle: "Mid-market housing projects are being phased, not cancelled, according to industry groups.",
      categoryId: construction.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&auto=format&fit=crop",
      alt: "Construction site",
      body: `<p>Several Nairobi-area developers have split large schemes into smaller phases rather than halt sites outright, citing input costs and slower off-plan sales.</p>
<p>Contractors say skilled labour is still available, but working-capital facilities remain the binding constraint.</p>`,
    },
    {
      title: "Retail groups expand into secondary cities as mall traffic shifts",
      subtitle: "National chains are testing smaller formats outside Nairobi and Mombasa.",
      categoryId: business.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&auto=format&fit=crop",
      alt: "Retail shopping interior",
      body: `<p>Consumer businesses are following household growth into county capitals, pairing smaller stores with warehouse-backed e-commerce.</p>
<p>Landlords in secondary cities are offering more flexible leases to fill new retail shells.</p>`,
    },
    {
      title: "Housing levy debate turns to delivery timelines and title security",
      subtitle: "Lawmakers and industry groups want clearer reporting on affordable-housing completions.",
      categoryId: policy.id,
      contentType: "NEWS",
      image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&auto=format&fit=crop",
      alt: "Policy and planning documents",
      body: `<p>Draft oversight proposals would require more frequent public reporting on affordable-housing disbursements, completions, and title issuance.</p>
<p>Industry groups argue that demand exists, but buyers still stall without clean titles and mortgage products that match local incomes.</p>`,
    },
  ];

  for (const sample of sampleArticles) {
    const slug = slugify(sample.title);
    const bodyText = sample.body.replace(/<[^>]+>/g, " ");
    await prisma.article.upsert({
      where: { slug },
      update: {},
      create: {
        title: sample.title,
        slug,
        subtitle: sample.subtitle,
        body: sample.body,
        excerpt: sample.subtitle,
        authorId: editorAuthor.id,
        categoryId: sample.categoryId,
        editorialStatus: "PUBLISHED",
        contentType: sample.contentType,
        publishedAt: new Date(),
        readingTimeMinutes: readingTimeMinutes(bodyText),
        medicalDisclaimerRequired: true,
        medicalReviewerId: marketsReviewer.id,
        lastReviewedAt: new Date(),
        factCheckStatus: "VERIFIED",
        seoTitle: sample.title,
        seoDescription: sample.subtitle,
        searchText: `${sample.title} ${sample.subtitle} ${bodyText}`.toLowerCase(),
        featuredImageUrl: sample.image,
        featuredImageAlt: sample.alt,
        citations: {
          create: [
            {
              label: "Primary reporting notes",
              url: "https://habarimali.news/about",
              note: "Editorial synthesis with attribution to public statements",
            },
          ],
        },
      },
    });
  }

  await prisma.source.upsert({
    where: { slug: "newsapi" },
    update: {},
    create: {
      name: "NewsAPI",
      slug: "newsapi",
      websiteUrl: "https://newsapi.org",
      apiProvider: "newsapi",
      credibility: 70,
      notes: "Licensed API; store metadata and generate original briefs only",
    },
  });

  await prisma.newsletter.upsert({
    where: { slug: "daily-digest" },
    update: {},
    create: {
      name: "Daily Digest",
      slug: "daily-digest",
      description: "A concise daily briefing on property, investment, and business news.",
      frequency: "daily",
      topicSlugs: JSON.stringify(["property", "investment", "business"]),
    },
  });

  await prisma.newsletter.upsert({
    where: { slug: "weekly-markets" },
    update: {},
    create: {
      name: "Weekly Markets Briefing",
      slug: "weekly-markets",
      description: "Week-in-review for investors, developers, and business readers.",
      frequency: "weekly",
      topicSlugs: JSON.stringify(["markets", "investment", "economy"]),
    },
  });

  for (const job of [
    { name: "ingest", cronExpr: "*/30 * * * *", configJson: JSON.stringify({ maxArticles: 20 }) },
    { name: "autopublish", cronExpr: "*/15 * * * *", configJson: JSON.stringify({ maxDaily: 12 }) },
    { name: "social", cronExpr: "*/10 * * * *", configJson: JSON.stringify({}) },
    { name: "newsletter-draft", cronExpr: "0 6 * * *", configJson: JSON.stringify({}) },
  ]) {
    await prisma.scheduledJob.upsert({
      where: { name: job.name },
      update: job,
      create: job,
    });
  }

  await prisma.setting.upsert({
    where: { key: "autopost.maxDaily" },
    update: { value: "12" },
    create: { key: "autopost.maxDaily", value: "12" },
  });
  await prisma.setting.upsert({
    where: { key: "autopost.minCredibility" },
    update: { value: "60" },
    create: { key: "autopost.minCredibility", value: "60" },
  });
  await prisma.setting.upsert({
    where: { key: "editorial.defaultTone" },
    update: { value: "precise, international, non-sensational" },
    create: { key: "editorial.defaultTone", value: "precise, international, non-sensational" },
  });

  await prisma.directoryListing.upsert({
    where: { slug: "example-nairobi-estates" },
    update: {},
    create: {
      name: "Example Nairobi Estates",
      slug: "example-nairobi-estates",
      type: "HOSPITAL",
      description: "Illustrative directory listing for a property developer.",
      city: "Nairobi",
      country: "Kenya",
      websiteUrl: "https://habarimali.news",
      isVerified: true,
      isFeatured: true,
      servicesJson: JSON.stringify(["Residential", "Commercial", "Land"]),
    },
  });

  await prisma.setting.upsert({
    where: { key: "news.enabled" },
    update: { value: "true" },
    create: { key: "news.enabled", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.provider" },
    update: { value: "rss" },
    create: { key: "news.provider", value: "rss" },
  });
  await prisma.setting.upsert({
    where: { key: "news.query" },
    update: { value: "property OR real estate OR investment OR markets OR business Kenya" },
    create: {
      key: "news.query",
      value: "property OR real estate OR investment OR markets OR business Kenya",
    },
  });
  await prisma.setting.upsert({
    where: { key: "news.maxArticles" },
    update: {},
    create: { key: "news.maxArticles", value: "20" },
  });
  await prisma.setting.upsert({
    where: { key: "news.autoDraft" },
    update: {},
    create: { key: "news.autoDraft", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.rssFeeds" },
    update: {
      value: JSON.stringify([
        "https://feeds.bbci.co.uk/news/business/rss.xml",
        "https://www.theguardian.com/uk/business/rss",
        "https://www.theguardian.com/money/property/rss",
      ]),
    },
    create: {
      key: "news.rssFeeds",
      value: JSON.stringify([
        "https://feeds.bbci.co.uk/news/business/rss.xml",
        "https://www.theguardian.com/uk/business/rss",
        "https://www.theguardian.com/money/property/rss",
      ]),
    },
  });

  await prisma.source.upsert({
    where: { slug: "markets-rss" },
    update: {
      name: "Curated Markets RSS",
      apiProvider: "rss",
      credibility: 75,
      isApproved: true,
    },
    create: {
      name: "Curated Markets RSS",
      slug: "markets-rss",
      websiteUrl: "https://habarimali.news",
      apiProvider: "rss",
      credibility: 75,
      notes: "Default free provider — BBC Business, Guardian Business/Property, Kenya desk feeds",
    },
  });

  console.log("Seed complete. Admin: admin@habarimali.news / admin123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
